// Linha de bordar: tubos com a torção dos fios e o brilho do algodão mercerizado, e os pontos
// feitos com ela. Todo bordado aparece por um número só, uAv: quantos pontos já foram dados.
// Assim a mesma peça serve para bordar, desmanchar e aparecer pronta.

import { BufferAttribute, BufferGeometry, Color, Mesh, Vector2, Vector3, Vector4 } from '../../vendor/three.js';
import { ARGOLA, BRACO, CASINHA, GLSL_PANO, PASSO, RETALHO, material, materialDeSombra, pano } from './base.js';

/**
 * Transforma caminhos em tubos numa geometria só.
 * caminho: { pts: [[x,y,z]...], ponto: n, base: [x,y,z], ponta: [x,y,z], laco: bool, raio }
 */
export function tecer(caminhos, lados = 7) {
  let nv = 0;
  let ni = 0;
  for (const c of caminhos) { nv += c.pts.length * (lados + 1); ni += (c.pts.length - 1) * lados * 6; }
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const tg = new Float32Array(nv * 3);
  const fio = new Float32Array(nv * 4);
  const base = new Float32Array(nv * 4);
  const ponta = new Float32Array(nv * 4);
  const ind = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0;
  let k = 0;
  const T = new Vector3(); const L = new Vector3(); const N = new Vector3(); const cima = new Vector3(0, 1, 0);
  for (const c of caminhos) {
    const n = c.pts.length;
    let comp = 0;
    const ladoAntes = new Vector3(1, 0, 0);
    for (let i = 0; i < n; i++) {
      const p = c.pts[i];
      const a = c.pts[Math.max(0, i - 1)];
      const b = c.pts[Math.min(n - 1, i + 1)];
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (i) comp += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
      L.crossVectors(T, cima);
      if (L.lengthSq() < 0.02) L.copy(ladoAntes).addScaledVector(T, -ladoAntes.dot(T));
      L.normalize();
      if (i && L.dot(ladoAntes) < 0) L.negate();
      ladoAntes.copy(L);
      N.crossVectors(L, T).normalize();
      for (let j = 0; j <= lados; j++) {
        const ang = (j / lados) * Math.PI * 2;
        const cs = Math.cos(ang); const sn = Math.sin(ang);
        pos.set(p, v * 3);
        nor.set([L.x * cs + N.x * sn, L.y * cs + N.y * sn, L.z * cs + N.z * sn], v * 3);
        tg.set([T.x, T.y, T.z], v * 3);
        fio.set([c.ponto, i / (n - 1), ang, comp], v * 4);
        base.set([...c.base, c.raio], v * 4);
        ponta.set([...c.ponta, c.laco ? 1 : 0], v * 4);
        if (i < n - 1 && j < lados) {
          const q = v + lados + 1;
          ind.set([v, q, v + 1, q, q + 1, v + 1], k);
          k += 6;
        }
        v++;
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('aTg', new BufferAttribute(tg, 3));
  g.setAttribute('aFio', new BufferAttribute(fio, 4));
  g.setAttribute('aBase', new BufferAttribute(base, 4));
  g.setAttribute('aPonta', new BufferAttribute(ponta, 4));
  g.setIndex(new BufferAttribute(ind, 1));
  return g;
}

const GLSL_FIO = /* glsl */`
attribute vec3 aTg;
attribute vec4 aFio;   // número do ponto, onde ao longo dele (0 a 1), ângulo em volta, comprimento
attribute vec4 aBase;  // furo de onde sai; raio
attribute vec4 aPonta; // furo onde entra; 1 se é laço de corrente
uniform float uAv;
uniform float uFrouxo;
uniform vec3 uFim;     // onde está o fundo da agulha agora
uniform vec4 uOnde;    // lugar no pano e escala
uniform vec2 uGiro;
varying vec3 vTg;
varying vec3 vFio;
vec3 gira(vec3 v) { return vec3(v.x * uGiro.x + v.z * uGiro.y, v.y, v.z * uGiro.x - v.x * uGiro.y); }
void fioAgora(out vec3 c, out float r) {
  float l = uAv - aFio.x;
  float s = aFio.y;
  float arco = 4. * s * (1. - s);
  c = position;
  r = aBase.w;
  if (l <= 0.) { c = aBase.xyz - vec3(0., .1, 0.); r = 0.; return; }
  if (aPonta.w < .5) {
    if (l < 1.) c += (uFim - aPonta.xyz) * s;
    c.y += .30 * arco * smoothstep(.4, 1., l) * (1. - smoothstep(1., 1.42, l));
  } else {
    float g = smoothstep(0., .55, l);
    float laco = 1. + .5 * (1. - smoothstep(.5, 1.35, l));
    c = aBase.xyz + (position - aBase.xyz) * vec3(g * laco, 1., g * laco);
    float volta = sin(3.14159 * s);
    c += (uFim - aPonta.xyz) * volta * volta * .5 * pow(max(0., 1. - l), 2.);
    c.y += .13 * volta * (1. - smoothstep(.8, 1.5, l));
  }
  // ponto prestes a soltar: a linha perde a tensão
  c.y += uFrouxo * arco * .17 * (.7 + .3 * sin(aFio.x * 2.4 + 1.));
  c.xz += uFrouxo * arco * .06 * vec2(sin(aFio.x * 3.1 + s * 5.), cos(aFio.x * 1.7 + s * 4.));
}
`;

const GLSL_TORCAO = /* glsl */`
{
  vec3 T = normalize(vTg), B = normalize(cross(T, normal));
  float fase = vFio.x * ${(3 / (Math.PI * 2)).toFixed(5)} + vFio.y * 6.2;
  float f = fract(fase) * 2. - 1.;
  float nitido = 1. - smoothstep(.25, .8, fwidth(fase));
  vec3 g = normalize(B * (.4775 / max(.01, vFio.z)) + T * 6.2);
  float fibra = sin(fase * 44. + sin(vFio.y * 11.) * 1.6);
  normal = normalize(normal + g * (f * .74 + fibra * .13) * nitido);
  diffuseColor.rgb *= mix(.84, (.46 + .6 * sqrt(max(0., 1. - f * f))) * (.96 + .05 * fibra), nitido);
}
`;

const GLSL_SEDA = /* glsl */`
#if NUM_DIR_LIGHTS > 0
{
  vec3 H = normalize(directionalLights[0].direction + normalize(vViewPosition));
  float t = dot(normalize(vTg), H);
  float luz = dot(reflectedLight.directDiffuse, vec3(1.)) / max(.03, dot(diffuseColor.rgb, vec3(1.)));
  float seda = pow(max(0., 1. - t * t), 26.) * pow(max(0., dot(normal, H)), 5.);
  reflectedLight.directSpecular += (diffuseColor.rgb * .75 + .25) * luz * seda * uBrilho;
}
#endif
`;

/** Material de linha. `livre` é a linha solta da agulha, que não segue o pano. */
export function materialDeLinha(cor, { livre = false, colcha = false, brilho = 1.1 } = {}) {
  const u = {
    uAv: { value: livre ? 99 : 0 },
    uFrouxo: { value: 0 },
    uFim: { value: new Vector3() },
    uOnde: { value: new Vector4(0, 0, 0, 1) },
    uGiro: { value: new Vector2(1, 0) },
    uBrilho: { value: brilho },
  };
  const remendo = {
    chave: `linha${livre ? '-livre' : ''}${colcha ? '-colcha' : ''}`,
    defines: colcha ? { COLCHA: 1 } : {},
    uniforms: { ...pano, ...u },
    vertex: [
      ['#include <common>', `#include <common>\n${GLSL_PANO}\n${GLSL_FIO}`],
      ['#include <beginnormal_vertex>', 'vec3 objectNormal = gira(normal);'],
      ['#include <begin_vertex>', livre
        ? 'vec3 transformed = position + normal * aBase.w; vTg = normalMatrix * aTg; vFio = vec3(aFio.z, aFio.w, aBase.w);'
        : `vec3 fC; float fR; fioAgora(fC, fR);
           vec3 transformed = deforma(gira(fC + normal * fR) * uOnde.w + uOnde.xyz);
           vTg = normalMatrix * gira(aTg); vFio = vec3(aFio.z, aFio.w, fR);`],
    ],
    fragment: [
      ['#include <common>', '#include <common>\nvarying vec3 vTg;\nvarying vec3 vFio;\nuniform float uBrilho;'],
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${GLSL_TORCAO}`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>\n${GLSL_SEDA}`],
    ],
  };
  const m = material({ color: new Color(cor), roughness: 0.66 }, remendo);
  m.userData = { u, sombra: materialDeSombra({ ...remendo, vertex: [remendo.vertex[0], remendo.vertex[2]] }) };
  return m;
}

export function malhaDeLinha(geometria, mat) {
  const malha = new Mesh(geometria, mat);
  malha.customDepthMaterial = mat.userData.sombra;
  malha.castShadow = malha.receiveShadow = true;
  malha.frustumCulled = false;
  malha.u = mat.userData.u;
  return malha;
}

// ---------------------------------------------------------------- pontos

const RAIO_DO_FIO = 0.066;

/** Um ponto reto sobre o pano, de a até b: mergulha nos dois furos. */
function pontoReto(a, b, ponto, { raio = RAIO_DO_FIO, alto = 0, n = 14, lado = 0, abre = 0, curva = 0 } = {}) {
  const dx = b[0] - a[0]; const dz = b[1] - a[1];
  const comp = Math.hypot(dx, dz);
  const lx = -dz / comp; const lz = dx / comp;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    // mais amostras perto dos furos, onde a linha dobra
    const t = i / n;
    const s = t - Math.sin(t * Math.PI * 2) / (Math.PI * 2) * 0.72;
    const beira = Math.min(s, 1 - s) * comp;
    const sobe = Math.min(1, beira / 0.13);
    const y = -0.075 + (raio * 0.92 + 0.075 + (typeof alto === 'function' ? alto(s) : alto)) * Math.sin(sobe * Math.PI / 2);
    const junta = 0.3 + 0.7 * Math.min(1, beira / 0.34) ** 0.7;
    const fora = lado * abre * junta + curva * 4 * s * (1 - s);
    pts.push([a[0] + dx * s + lx * fora, y, a[1] + dz * s + lz * fora]);
  }
  return { pts, ponto, base: [a[0], 0, a[1]], ponta: [b[0], 0, b[1]], raio };
}

/** X: um ponto-cruz de quatro fios, uma perna por cima da outra. */
export function geometriaDoX() {
  const b = BRACO;
  const pernas = [[[-b, b], [b, -b]], [[b, b], [-b, -b]]];
  const caminhos = [];
  pernas.forEach(([de, ate], i) => {
    for (let f = 0; f < 4; f++) {
      const lado = f - 1.5;
      const tremor = [0.012, -0.016, 0.01, -0.01][(f + i) % 4];
      const alto = i === 0
        ? (s) => (Math.abs(lado) < 1 ? 0.012 : 0) - 0.012 * Math.exp(-(((s - 0.5) / 0.16) ** 2))
        : (s) => (Math.abs(lado) < 1 ? 0.012 : 0) + 0.105 * Math.exp(-(((s - 0.5) / 0.17) ** 4));
      caminhos.push(pontoReto(de, ate, i, { n: 26, lado, abre: 0.118, curva: tremor, alto }));
    }
  });
  return tecer(caminhos, 8);
}

export const ELOS = 10;

/** O: uma argola de ponto corrente, cada elo preso dentro do anterior. */
export function geometriaDoO() {
  const caminhos = [];
  const passo = (Math.PI * 2) / ELOS;
  for (let e = 0; e < ELOS; e++) {
    const a0 = -Math.PI * 0.5 + e * passo;
    const pts = [];
    const n = 24;
    const noArco = (ao, fora) => {
      const a = a0 + ao;
      const r = ARGOLA + fora;
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const f = t * Math.PI * 2;
      const longe = (1 - Math.cos(f)) / 2;
      const ao = passo * 1.2 * longe;
      const fora = Math.sin(f) * (0.052 + 0.082 * longe) * 1.1;
      const [x, z] = noArco(ao, fora);
      const beira = Math.min(t, 1 - t);
      let y = RAIO_DO_FIO * 0.95;
      y += 0.085 * Math.exp(-(((beira - 0.13) / 0.1) ** 2));          // passa por cima do elo anterior
      y -= 0.17 * Math.exp(-((beira / 0.045) ** 2));                   // some no furo
      pts.push([x, y, z]);
    }
    const [bx, bz] = noArco(0, 0);
    const [px, pz] = noArco(passo * 1.2, 0);
    caminhos.push({ pts, ponto: e, base: [bx, 0, bz], ponta: [px, 0, pz], laco: true, raio: 0.07 });
  }
  return tecer(caminhos, 7);
}

/** Fileira de pontos de a até b. vao é o espaço entre um ponto e outro (alinhavo) ou 0 (ponto atrás). */
function fileira(a, b, { passo, vao = 0, raio, primeiro = 0, alto = 0, fios = 1 }) {
  const comp = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(comp / passo));
  const em = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const caminhos = [];
  for (let i = 0; i < n; i++) {
    const s0 = (i + vao / 2) / n;
    const s1 = (i + 1 - vao / 2) / n;
    for (let f = 0; f < fios; f++) {
      caminhos.push(pontoReto(em(s0), em(s1), primeiro + i, {
        raio, n: 9, alto, lado: fios > 1 ? f - (fios - 1) / 2 : 0, abre: raio * 1.75, curva: ((i * 7919) % 13 - 6) * 0.0014,
      }));
    }
  }
  return caminhos;
}

/** A grade do jogo da velha em ponto atrás. */
export function geometriaDaGrade() {
  const m = PASSO / 2;
  const l = PASSO * 1.47;
  const o = { passo: 0.33, raio: 0.047 };
  return tecer([
    ...fileira([-m, -l], [-m, l], o), ...fileira([m, -l], [m, l], o),
    ...fileira([-l, -m], [l, -m], { ...o, alto: 0.012 }), ...fileira([-l, m], [l, m], { ...o, alto: 0.012 }),
  ], 6);
}

/** Colcha: as grades miúdas dos nove retalhos. */
export function geometriaDasGradinhas() {
  const m = CASINHA / 2;
  const l = CASINHA * 1.42;
  const c = [];
  for (let r = 0; r < 9; r++) {
    const x = ((r % 3) - 1) * RETALHO;
    const z = (Math.floor(r / 3) - 1) * RETALHO;
    for (const s of [-m, m]) {
      c.push(...fileira([x + s, z - l], [x + s, z + l], { passo: 0.24, raio: 0.024 }));
      c.push(...fileira([x - l, z + s], [x + l, z + s], { passo: 0.24, raio: 0.024, alto: 0.006 }));
    }
  }
  return tecer(c, 5);
}

/** Colcha: ponto de pena por cima das emendas. */
export function geometriaDasEmendas() {
  const c = [];
  const L = RETALHO * 1.5;
  for (const s of [-RETALHO / 2, RETALHO / 2]) {
    const n = 44;
    for (let i = 0; i < n; i++) {
      const a = -L + (i / n) * 2 * L;
      const b = a + (2 * L) / n;
      const v = i % 2 ? 0.1 : -0.1;
      c.push(pontoReto([s, a], [s + v, b], 0, { raio: 0.021, n: 6 }));
      c.push(pontoReto([a, s], [b, s + v], 0, { raio: 0.021, n: 6 }));
    }
  }
  return tecer(c, 5);
}

/** O fio da vitória: alinhavo que atravessa as três casas, por cima dos bordados. */
export function fioDaVitoria(a, b, escala = 1) {
  const caminhos = fileira(a, b, { passo: 0.74 * escala, vao: 0.3, raio: 0.06 * escala, alto: 0.15 * escala, fios: 2 });
  return { geometria: tecer(caminhos, 7), pontos: caminhos.length / 2 };
}

/** Deu velha: alinhavo em volta do pano inteiro, na linha dela. */
export function roda(raio, n = 30) {
  const caminhos = [];
  const em = (t) => { const a = -Math.PI * 0.75 + t * Math.PI * 2; return [Math.cos(a) * raio, Math.sin(a) * raio]; };
  for (let i = 0; i < n; i++) {
    for (let f = 0; f < 2; f++) {
      caminhos.push(pontoReto(em((i + 0.14) / n), em((i + 0.86) / n), i, { raio: 0.052, n: 9, lado: f - 0.5, abre: 0.095, curva: -0.02 }));
    }
  }
  return { geometria: tecer(caminhos, 6), pontos: n };
}
