// O pano: linho esticado no bastidor, a sobra em volta com barrado de crochê, e a colcha.

import { BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, TorusGeometry, Vector3, Vector4 } from '../../vendor/three.js';
import { ALTURA, ARGOLA, BRACO, CASINHA, GLSL_PANO, GLSL_RUIDO, GRAUDO, PASSO, RAIO, RETALHO, material, materialDeSombra, pano } from './base.js';
import { FIOS_DO_LINHO } from './texturas.js';

const TRAMA = (13.2 / FIOS_DO_LINHO).toFixed(4);

// O risco: antes de bordar se desenha no pano com lápis azul. É o que aparece ao passar por uma casa.
export const risco = { uRisco: { value: new Vector4(0, 0, 0, 0) }, uRiscoEscala: { value: 1 } };

const GLSL_LINHO = /* glsl */`
#include <normal_fragment_maps>
vec4 lin = texture2D(uLinho, vPano * ${TRAMA});
{
  vec2 inc = lin.rg * 2. - 1.;
  normal = normalize(normal + (viewMatrix[0].xyz * inc.x + viewMatrix[2].xyz * inc.y) * uTrama);
}
float manchas = nuvem(vPano * .9 + 3.) * .7 + ruido(vPano * vec2(1.4, 21.)) * .16 + ruido(vPano * vec2(23., 1.2)) * .16;
float trama = (.60 + .46 * lin.b) * (.84 + .28 * lin.a);
`;

// Sombra de contato dos bordados, calculada pela forma deles.
const GLSL_CONTATO = /* glsl */`
float contato(vec2 q, vec4 f) {
  float x = min(abs(q.x - q.y), abs(q.x + q.y)) * .7071;
  float fora = max(0., max(abs(q.x), abs(q.y)) - ${BRACO.toFixed(3)});
  x = length(vec2(max(0., x - .2), fora));
  float o = max(0., abs(length(q) - ${ARGOLA.toFixed(3)}) - .13);
  return 1. - .5 * f.x * exp(-x * x / .012) - .5 * f.y * exp(-o * o / .012);
}
`;

const GLSL_RISCO = /* glsl */`
{
  vec2 q = (vPano - uRisco.xy) / uRiscoEscala;
  float t = 1.;
  float corre = 0.;
  if (uRisco.z < .5) {
    float a = abs(q.x - q.y) * .7071, b = abs(q.x + q.y) * .7071;
    t = min(a, b);
    corre = a < b ? q.x + q.y : q.x - q.y;
    if (max(abs(q.x), abs(q.y)) > ${BRACO.toFixed(3)}) t = 1.;
  } else {
    t = abs(length(q) - ${ARGOLA.toFixed(3)});
    corre = atan(q.y, q.x) * .82;
  }
  float traco = smoothstep(.34, .44, abs(fract(corre * 5.5) - .5) + .12);
  float lapis = (1. - smoothstep(.018, .042, t)) * (.55 + .45 * traco) * (.55 + .6 * lin.b);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .19, .46), clamp(lapis * uRisco.w, 0., 1.));
}
`;

const NORMAL_DO_PANO = /* glsl */`
vPano = position.xz;
vec3 objectNormal;
{
  const float e = .035;
  vec3 c = deforma(position), a = deforma(position + vec3(e, 0., 0.)), b = deforma(position + vec3(0., 0., e));
  objectNormal = normalize(cross(b - c, a - c));
}`;

export function linhoNoBastidor(linho) {
  // malha polar: mais fina onde o tecido trabalha
  const aneis = 86; const voltas = 200;
  const pos = new Float32Array((aneis * voltas + 1) * 3);
  const ind = [];
  for (let i = 0; i < aneis; i++) {
    const r = ((i + 1) / aneis) * (RAIO + 0.02);
    for (let j = 0; j < voltas; j++) {
      const a = ((j + (i % 2) * 0.5) / voltas) * Math.PI * 2;
      const dobra = r > RAIO - 0.22 ? Math.sin(((r - RAIO + 0.22) / 0.24) * Math.PI) * 0.055 : 0; // aro de dentro por baixo
      pos.set([Math.cos(a) * r, dobra, Math.sin(a) * r], (1 + i * voltas + j) * 3);
    }
  }
  const id = (i, j) => (i < 0 ? 0 : 1 + i * voltas + (j % voltas));
  for (let j = 0; j < voltas; j++) ind.push(0, id(0, j + 1), id(0, j));
  for (let i = 0; i < aneis - 1; i++) {
    for (let j = 0; j < voltas; j++) {
      const [a, b, c, d] = [id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1)];
      if (i % 2) ind.push(a, d, c, a, b, d); else ind.push(a, b, c, b, d, c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(ind);

  const remendo = {
    chave: 'pano',
    uniforms: { ...pano, ...risco, uLinho: { value: linho }, uTrama: { value: 1.05 } },
    vertex: [
      ['#include <common>', `#include <common>\nvarying vec2 vPano;\n${GLSL_PANO}`],
      ['#include <beginnormal_vertex>', NORMAL_DO_PANO],
      ['#include <begin_vertex>', 'vec3 transformed = deforma(position);'],
    ],
    fragment: [
      ['#include <common>', `#include <common>\nvarying vec2 vPano;\nuniform sampler2D uLinho;\nuniform float uTrama;\nuniform vec4 uPontos[9];\nuniform vec4 uRisco;\nuniform float uRiscoEscala;\n${GLSL_RUIDO}\n${GLSL_CONTATO}`],
      ['#include <normal_fragment_maps>', /* glsl */`${GLSL_LINHO}
        diffuseColor.rgb *= trama * (.88 + .22 * manchas);
        ${GLSL_RISCO}
        {
          vec2 casa = clamp(floor(vPano / ${PASSO.toFixed(3)} + .5), -1., 1.);
          vec2 q = vPano - casa * ${PASSO.toFixed(3)};
          vec4 f = uPontos[int(casa.x + 1. + (casa.y + 1.) * 3.)];
          float sombra = contato(q, f);
          vec2 a = abs(q) - ${BRACO.toFixed(3)};
          sombra *= 1. - .6 * f.x * exp(-dot(a, a) / .0025);
          vec2 g = abs(abs(vPano) - ${(PASSO / 2).toFixed(3)});
          vec2 dentro = 1. - smoothstep(${(PASSO * 1.45).toFixed(3)}, ${(PASSO * 1.5).toFixed(3)}, abs(vPano.yx));
          sombra *= 1. - .26 * max(dentro.x * exp(-g.x * g.x / .006), dentro.y * exp(-g.y * g.y / .006));
          sombra *= 1. - .55 * smoothstep(${(RAIO - 0.55).toFixed(3)}, ${(RAIO + 0.02).toFixed(3)}, length(vPano));
          diffuseColor.rgb *= sombra;
        }`],
    ],
  };
  const malha = new Mesh(g, material({ color: '#ebe2d0', roughness: 0.94 }, remendo));
  malha.receiveShadow = true;
  malha.frustumCulled = false;
  return malha;
}

// ---------------------------------------------------------------- sobra do pano sobre a mesa

const MEIO_PANO = 5.18;
const GIRO_DO_PANO = 0.13;

/** Distância do centro até a beira do pano (quadrado de cantos macios, um pouco torto). */
function beira(a) {
  const t = a - GIRO_DO_PANO;
  const p = 7;
  return MEIO_PANO / (Math.abs(Math.cos(t)) ** p + Math.abs(Math.sin(t)) ** p) ** (1 / p) * (1 + 0.012 * Math.sin(a * 5 + 1));
}

function alturaDaSobra(r, a) {
  const fim = beira(a);
  const t = Math.min(1, Math.max(0, (r - RAIO - 0.16) / (fim - RAIO - 0.16)));
  const desce = (1 - t) ** 1.7;
  const prega = 0.5 + 0.5 * Math.sin(a * 13 + Math.sin(a * 3 + 1) * 2.1 + t * 0.9);
  const miuda = 0.5 + 0.5 * Math.sin(a * 29 + Math.sin(a * 5) * 1.6 - t * 1.4);
  const onda = (prega ** 2 * 0.24 + miuda ** 2 * 0.07) * Math.sin(Math.min(1, t * 1.25 + 0.08) * Math.PI * 0.86) * (1 - t * 0.35);
  return -ALTURA + 0.035 + desce * (ALTURA - 0.22) + onda;
}

export function sobraDoPano(linho) {
  const aneis = 34; const voltas = 360;
  const pos = new Float32Array(aneis * voltas * 3);
  const ind = [];
  for (let i = 0; i < aneis; i++) {
    for (let j = 0; j < voltas; j++) {
      const a = (j / voltas) * Math.PI * 2;
      const r = RAIO + 0.16 + (beira(a) - RAIO - 0.16) * (i / (aneis - 1));
      pos.set([Math.cos(a) * r, alturaDaSobra(r, a), Math.sin(a) * r], (i * voltas + j) * 3);
      if (i < aneis - 1) {
        const k = i * voltas + j; const l = i * voltas + ((j + 1) % voltas);
        ind.push(k, l, k + voltas, l, l + voltas, k + voltas);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  const malha = new Mesh(g, material({ color: '#e6dcc8', roughness: 0.95 }, {
    chave: 'sobra',
    uniforms: { uLinho: { value: linho }, uTrama: { value: 0.9 } },
    vertex: [
      ['#include <common>', '#include <common>\nvarying vec2 vPano;\nvarying float vAlto;'],
      ['#include <begin_vertex>', '#include <begin_vertex>\nvPano = position.xz; vAlto = position.y;'],
    ],
    fragment: [
      ['#include <common>', `#include <common>\nvarying vec2 vPano;\nvarying float vAlto;\nuniform sampler2D uLinho;\nuniform float uTrama;\n${GLSL_RUIDO}`],
      ['#include <normal_fragment_maps>', /* glsl */`${GLSL_LINHO}
        float r = length(vPano);
        diffuseColor.rgb *= trama * (.88 + .22 * manchas);
        diffuseColor.rgb *= 1. - .6 * exp(-pow((r - ${(RAIO + 0.2).toFixed(3)}) / .34, 2.));
        diffuseColor.rgb *= .74 + .26 * smoothstep(${(-ALTURA).toFixed(3)}, ${(-ALTURA + 0.26).toFixed(3)}, vAlto);`],
    ],
  }));
  malha.castShadow = malha.receiveShadow = true;

  // barrado de crochê: uma volta de argolas miúdas e outra de bicos
  const pontos = [];
  let anterior = null;
  let sobraComp = 0;
  const PASSO_DO_BICO = 0.235;
  for (let j = 0; j <= 4000; j++) {
    const a = (j / 4000) * Math.PI * 2;
    const r = beira(a);
    const p = new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    if (anterior) {
      sobraComp += p.distanceTo(anterior);
      if (sobraComp >= PASSO_DO_BICO) {
        sobraComp = 0;
        const t = p.clone().sub(anterior).normalize();
        pontos.push({ p, a, r, t, fora: new Vector3(t.z, 0, -t.x) });
      }
    }
    anterior = p;
  }
  const argola = new TorusGeometry(0.105, 0.036, 6, 14);
  argola.rotateX(Math.PI / 2);
  const croche = new InstancedMesh(argola, material({ color: '#f6efe0', roughness: 0.8 }, { chave: 'croche' }), pontos.length * 2);
  const m = new Matrix4(); const q = new Quaternion(); const e = new Vector3();
  pontos.forEach(({ p, a, r, t, fora }, i) => {
    q.setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(-t.z, t.x));
    const y = alturaDaSobra(r, a) + 0.03;
    const volta = p.clone().addScaledVector(fora, 0.09);
    croche.setMatrixAt(i * 2, m.compose(volta.setY(y), q, e.set(1.12, 1, 0.95)));
    const bico = p.clone().addScaledVector(t, PASSO_DO_BICO / 2).addScaledVector(fora, 0.27);
    croche.setMatrixAt(i * 2 + 1, m.compose(bico.setY(y - 0.012), q, e.set(1.24, 1, i % 2 ? 1.55 : 1.0)));
  });
  croche.castShadow = croche.receiveShadow = true;
  croche.frustumCulled = false;
  return [malha, croche];
}

// ---------------------------------------------------------------- colcha

const LADO_DA_COLCHA = RETALHO * 3 + 0.62;
export const colcha = { uAtivos: { value: new Float32Array(9).fill(1) } };

export function colchaDeRetalhos(linho) {
  const g = new PlaneGeometry(LADO_DA_COLCHA, LADO_DA_COLCHA, 210, 210);
  g.rotateX(-Math.PI / 2);
  const L = (RETALHO * 1.5).toFixed(3);
  const remendo = {
    chave: 'colcha',
    defines: { COLCHA: 1 },
    uniforms: { ...pano, ...risco, ...colcha, uLinho: { value: linho }, uTrama: { value: 0.8 } },
    vertex: [
      ['#include <common>', `#include <common>\nvarying vec2 vPano;\n${GLSL_PANO}
        vec3 naColcha(vec3 p) {
          float b = max(abs(p.x), abs(p.z)) - ${L};
          vec3 d = deforma(p);
          if (b > 0.) d.y = .12 * sqrt(max(0., 1. - pow(abs(b / .155 - 1.), 2.2))) - .13 * smoothstep(.2, .31, b);
          return d;
        }`],
      ['#include <beginnormal_vertex>', NORMAL_DO_PANO.replaceAll('deforma(', 'naColcha(')],
      ['#include <begin_vertex>', 'vec3 transformed = naColcha(position);'],
    ],
    fragment: [
      ['#include <common>', /* glsl */`#include <common>
        varying vec2 vPano; uniform sampler2D uLinho; uniform float uTrama; uniform vec4 uPontos[9]; uniform float uAtivos[9];
        uniform vec4 uRisco; uniform float uRiscoEscala;
        ${GLSL_RUIDO}
        ${GLSL_CONTATO}
        // nove panos lavados muitas vezes: claros, para a linha aparecer
        vec3 estampa(int i, vec2 q) {
          vec2 f; float t = 0.; vec3 a, b;
          if (i == 0) { a = vec3(.80, .74, .60); b = vec3(.30, .47, .58); f = step(.5, fract(q * 2.35 + .25)); t = (f.x + f.y) * .34; }
          else if (i == 1) { a = vec3(.82, .52, .50); b = vec3(.90, .82, .72); f = fract(q * 2.6 + vec2(floor(q.y * 2.6) * .5, 0.)) - .5; t = 1. - smoothstep(.13, .18, length(f)); }
          else if (i == 2) { a = vec3(.80, .60, .24); b = vec3(.88, .74, .42); t = smoothstep(.3, .36, abs(fract(q.x * 3.1) - .5)); }
          else if (i == 3) { a = vec3(.52, .66, .50); b = vec3(.86, .85, .70); f = fract(q * 1.9 + vec2(floor(q.y * 1.9) * .5, 0.)) - .5; float an = atan(f.y, f.x); t = 1. - smoothstep(.0, .035, length(f) - .155 - .055 * cos(an * 5.)); t *= smoothstep(.045, .07, length(f)); }
          else if (i == 4) { a = vec3(.84, .78, .65); b = a; }
          else if (i == 5) { a = vec3(.46, .62, .72); b = vec3(.82, .84, .80); f = fract(q * 3.4 + vec2(floor(q.y * 3.4) * .5, 0.)) - .5; t = 1. - smoothstep(.10, .15, length(f)); }
          else if (i == 6) { a = vec3(.82, .76, .62); b = vec3(.74, .33, .28); f = step(.72, fract(q * 1.75)); t = max(f.x, f.y) * .42 + f.x * f.y * .2; }
          else if (i == 7) { a = vec3(.62, .60, .72); b = vec3(.86, .82, .80); t = smoothstep(.36, .42, abs(fract((q.x + q.y) * 1.9) - .5)); }
          else { a = vec3(.84, .60, .58); b = vec3(.90, .80, .62); f = fract(q * 1.6 + .5) - .5; float an = atan(f.y, f.x); t = 1. - smoothstep(0., .035, length(f) - .15 - .06 * cos(an * 6.)); t *= smoothstep(.05, .075, length(f)); }
          return mix(a, b, t);
        }`],
      ['#include <normal_fragment_maps>', /* glsl */`${GLSL_LINHO}
        {
          float b = max(abs(vPano.x), abs(vPano.y)) - ${L};
          vec2 casa = clamp(floor(vPano / ${RETALHO.toFixed(3)} + .5), -1., 1.);
          vec2 q = vPano - casa * ${RETALHO.toFixed(3)};
          int i = int(casa.x + 1. + (casa.y + 1.) * 3.);
          vec3 cor = b > 0. ? vec3(.50, .075, .085) : estampa(i, q) * 1.02;
          diffuseColor.rgb = cor * trama * (.90 + .2 * manchas);
          ${GLSL_RISCO}
          vec4 f = uPontos[i];
          float sombra = contato(q / ${GRAUDO.toFixed(3)}, f);
          vec2 g = abs(abs(q) - ${(CASINHA / 2).toFixed(3)});
          vec2 dentro = 1. - smoothstep(${(CASINHA * 1.38).toFixed(3)}, ${(CASINHA * 1.46).toFixed(3)}, abs(q.yx));
          sombra *= 1. - .3 * max(dentro.x * exp(-g.x * g.x / .003), dentro.y * exp(-g.y * g.y / .003));
          vec2 c = ${(RETALHO / 2).toFixed(3)} - abs(q);
          sombra *= 1. - .5 * exp(-pow(min(c.x, c.y) / .07, 2.));
          float at = b > 0. ? .8 : uAtivos[i];
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.40, .44, .52), diffuseColor.rgb, at) * sombra;
        }`],
    ],
  };
  const malha = new Mesh(g, material({ color: '#ffffff', roughness: 0.92 }, remendo));
  malha.castShadow = malha.receiveShadow = true;
  malha.customDepthMaterial = materialDeSombra({ ...remendo, vertex: [remendo.vertex[0], remendo.vertex[2]] });
  malha.frustumCulled = false;
  return malha;
}

