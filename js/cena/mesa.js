// A mesa pintada e o que há em cima dela: retroses, caneca esmaltada, tesourinha, dedal, botões.

import {
  CircleGeometry, Color, CatmullRomCurve3, ExtrudeGeometry, Group, LatheGeometry, Mesh, PlaneGeometry, Shape, ShaderMaterial, TorusGeometry,
  TubeGeometry, Vector2, Vector3, NormalBlending,
} from '../../vendor/three.js';
import { ALTURA, GLSL_RUIDO, material } from './base.js';
import { aco, latao } from './bastidor.js';

const LADO_DA_MESA = 30;

export function tampo({ cor, relevo }) {
  const g = new PlaneGeometry(LADO_DA_MESA, LADO_DA_MESA);
  g.rotateX(-Math.PI / 2);
  const m = new Mesh(g, material({ map: cor, roughness: 0.62, envMapIntensity: 0.55 }, {
    chave: 'mesa',
    uniforms: { uRelevo: { value: relevo } },
    vertex: [
      ['#include <common>', '#include <common>\nvarying vec2 vTabua; varying vec3 vEx; varying vec3 vEz;'],
      ['#include <begin_vertex>', '#include <begin_vertex>\nvTabua = uv; vEx = normalMatrix * vec3(1., 0., 0.); vEz = normalMatrix * vec3(0., 0., -1.);'],
    ],
    fragment: [
      ['#include <common>', '#include <common>\nuniform sampler2D uRelevo; varying vec2 vTabua; varying vec3 vEx; varying vec3 vEz;'],
      ['#include <normal_fragment_maps>', /* glsl */`
        { vec3 n = texture2D(uRelevo, vTabua).xyz * 2. - 1.; normal = normalize(normal * n.z + normalize(vEx) * n.x + normalize(vEz) * n.y); }`],
    ],
  }));
  m.rotation.y = 0.17;
  m.position.y = -ALTURA;
  m.receiveShadow = true;
  return m;
}

const sombreia = (...ms) => ms.forEach((m) => { m.castShadow = m.receiveShadow = true; });
const torno = (pts, n = 40) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), n);

// Linha enrolada: voltas paralelas em torno do eixo y da peça.
const enrolada = (cor) => material({ color: new Color(cor), roughness: 0.6 }, {
  chave: 'enrolada',
  vertex: [
    ['#include <common>', '#include <common>\nvarying vec3 vLocal; varying vec3 vEixo;'],
    ['#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position; vEixo = normalMatrix * vec3(0., 1., 0.);'],
  ],
  fragment: [
    ['#include <common>', `#include <common>\nvarying vec3 vLocal; varying vec3 vEixo;\n${GLSL_RUIDO}`],
    ['#include <normal_fragment_maps>', /* glsl */`
      {
        float volta = atan(vLocal.z, vLocal.x) / 6.28318;
        float fase = vLocal.y * 19. + ruido(vec2(vLocal.y * 5., volta * 9. + 9.)) * .7;
        float f = fract(fase) * 2. - 1.;
        float nitido = 1. - smoothstep(.25, .9, fwidth(fase));
        normal = normalize(normal + normalize(vEixo) * f * .95 * nitido);
        diffuseColor.rgb *= mix(.82, .42 + .62 * sqrt(max(0., 1. - f * f)), nitido);
      }`],
  ],
});

/** Um retrós de pé na origem; `cor` é a linha. */
export function retros(cor, madeira) {
  const g = new Group();
  const lenho = material({ map: madeira, roughness: 0.55 }, { chave: 'madeira' });
  const corpo = new Mesh(torno([[0, 0], [0.4, 0], [0.45, 0.05], [0.45, 0.13], [0.25, 0.24], [0.2, 0.26], [0.2, 1.28], [0.25, 1.3], [0.45, 1.41], [0.45, 1.49], [0.4, 1.54], [0.12, 1.54], [0.1, 1.44], [0, 1.44]]), lenho);
  const linha = new Mesh(torno([[0.2, 0.22], [0.34, 0.235], [0.375, 0.31], [0.385, 0.77], [0.375, 1.23], [0.34, 1.305], [0.2, 1.32]]), enrolada(cor));
  sombreia(corpo, linha);
  g.add(corpo, linha);
  g.userData = { linha, cor };
  return g;
}

/** Deita um retrós na mesa, com o eixo no ângulo dado. */
export function deitar(r, angulo) {
  const g = new Group();
  r.rotation.z = Math.PI / 2;
  r.position.set(0.77, 0.45, 0);
  g.add(r);
  g.rotation.y = angulo;
  g.userData = r.userData;
  return g;
}

export function caneca() {
  const g = new Group();
  const esmalte = material({ color: '#efe9dc', roughness: 0.2, envMapIntensity: 1.1 }, { chave: 'esmalte' });
  const azul = material({ color: '#1c3f7c', roughness: 0.22 }, { chave: 'esmalte' });
  const corpo = new Mesh(torno([[0, 0], [1.12, 0], [1.24, 0.06], [1.28, 0.2], [1.3, 2.1], [1.33, 2.16], [1.27, 2.16], [1.23, 2.08], [1.2, 0.3], [0, 0.28]], 64), esmalte);
  const borda = new Mesh(new TorusGeometry(1.31, 0.052, 10, 72), azul);
  borda.rotation.x = Math.PI / 2;
  borda.position.y = 2.15;
  const curva = new CatmullRomCurve3([[1.24, 1.78, 0], [1.75, 1.86, 0], [2.08, 1.5, 0], [2.02, 0.95, 0], [1.68, 0.56, 0], [1.24, 0.5, 0]].map((p) => new Vector3(...p)));
  const alca = new Mesh(new TubeGeometry(curva, 36, 0.125, 10), esmalte);
  const cafe = new Mesh(new CircleGeometry(1.225, 48), material({ color: '#ffffff', roughness: 0.12, envMapIntensity: 1.6 }, {
    chave: 'cafe',
    vertex: [
      ['#include <common>', '#include <common>\nvarying vec2 vCafe; varying vec3 vEx; varying vec3 vEy;'],
      ['#include <begin_vertex>', '#include <begin_vertex>\nvCafe = position.xy; vEx = normalMatrix * vec3(1., 0., 0.); vEy = normalMatrix * vec3(0., 1., 0.);'],
    ],
    fragment: [
      ['#include <common>', `#include <common>\nvarying vec2 vCafe; varying vec3 vEx; varying vec3 vEy;\n${GLSL_RUIDO}`],
      ['#include <normal_fragment_maps>', /* glsl */`
        {
          // espuma na beira; a superfície treme um nada, e é isso que faz o café brilhar
          float r = length(vCafe) / 1.225;
          float espuma = smoothstep(.80, .97, r + (nuvem(vCafe * 2.4 + 4.) - .45) * .24);
          diffuseColor.rgb = mix(vec3(.028, .010, .004), vec3(.36, .19, .08), espuma * .85);
          vec2 n = vCafe * .16 + (vec2(nuvem(vCafe * 1.3), nuvem(vCafe * 1.3 + 9.)) - .46) * .24;
          normal = normalize(normal - normalize(vEx) * n.x - normalize(vEy) * n.y);
        }`],
    ],
  }));
  cafe.rotation.x = -Math.PI / 2;
  cafe.position.y = 1.72;
  sombreia(corpo, borda, alca);
  cafe.receiveShadow = true;
  // o vapor nasce no meio do café e sobe para o alto da tela
  const vapor = new Mesh(new PlaneGeometry(2.3, 4).translate(0, 2, 0), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: { uT: { value: 0 }, uForca: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      varying vec2 vUv; uniform float uT; uniform float uForca;
      ${GLSL_RUIDO}
      void main() {
        vec2 p = vUv;
        float x = (p.x - .5) * 2. + (nuvem(vec2(p.y * 2.2 - uT * .22, 3.)) - .45) * 1.5 * p.y;
        float fio = nuvem(vec2(x * 2.6, p.y * 2.4 - uT * .42));
        float a = smoothstep(.3, .7, fio) * exp(-x * x * 3.4) * smoothstep(0., .16, p.y) * pow(1. - p.y, 1.4);
        gl_FragColor = vec4(1., .955, .88, a * .62 * uForca);
      }`,
  }));
  vapor.position.set(0, 1.85, 0);
  vapor.renderOrder = 5;
  g.add(corpo, borda, alca, cafe, vapor);
  g.userData.vapor = vapor;
  return g;
}

export function tesourinha() {
  const g = new Group();
  const lamina = (lado) => {
    const s = new Shape();
    s.moveTo(-0.13, -0.35); s.lineTo(0.13, -0.35);
    s.quadraticCurveTo(0.17, 0.6, 0.02, 2.15); s.lineTo(-0.02, 2.15);
    s.quadraticCurveTo(-0.12, 0.8, -0.13, -0.35);
    const m = new Mesh(new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 10 }), aco());
    // lâmina côncava: a face reflete em degradê, não chapada
    const p = m.geometry.attributes.position; const n = m.geometry.attributes.normal; const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(n, i);
      if (Math.abs(v.z) < 0.9) continue;
      v.x += p.getX(i) * 3.4 * lado; v.y += (p.getY(i) - 0.7) * 0.22;
      n.setXYZ(i, ...v.normalize());
    }
    const h = new Group();
    const dourado = latao();
    const curva = new CatmullRomCurve3([[0, -0.3, 0.03], [0.05 * lado, -0.75, 0.03], [0.3 * lado, -1.15, 0.03], [0.36 * lado, -1.32, 0.03]].map((p) => new Vector3(...p)));
    const haste = new Mesh(new TubeGeometry(curva, 18, 0.075, 8), dourado);
    const argola = new Mesh(new TorusGeometry(0.36, 0.07, 10, 36), dourado);
    argola.scale.set(0.86, 1.22, 1);
    argola.rotation.z = lado * 0.25;
    argola.position.set(0.44 * lado, -1.7, 0.03);
    sombreia(m, haste, argola);
    h.add(m, haste, argola);
    h.rotation.z = lado * 0.17;
    h.position.z = lado > 0 ? 0.075 : 0;
    return h;
  };
  const eixo = new Mesh(torno([[0.11, 0], [0.11, 0.04], [0.09, 0.08], [0, 0.09]], 20), latao());
  eixo.rotation.x = Math.PI / 2;
  eixo.position.z = 0.15;
  sombreia(eixo);
  const deitada = new Group();
  deitada.add(lamina(1), lamina(-1), eixo);
  deitada.rotation.x = -Math.PI / 2;
  deitada.position.y = 0.07;
  g.add(deitada);
  return g;
}

export function dedal() {
  const m = new Mesh(torno([[0.4, 0], [0.43, 0.02], [0.43, 0.09], [0.385, 0.12], [0.33, 0.6], [0.29, 0.72], [0.2, 0.79], [0, 0.81]], 44), material({ color: '#cfd3d6', metalness: 1, roughness: 0.3, envMapIntensity: 1.5 }, {
    chave: 'dedal',
    vertex: [
      ['#include <common>', '#include <common>\nvarying vec3 vLocal; varying vec3 vEixo;'],
      ['#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position; vEixo = normalMatrix * vec3(0., 1., 0.);'],
    ],
    fragment: [
      ['#include <common>', '#include <common>\nvarying vec3 vLocal; varying vec3 vEixo;'],
      ['#include <normal_fragment_maps>', /* glsl */`
        {
          float l = floor(vLocal.y * 15.);
          vec2 f = fract(vec2(atan(vLocal.z, vLocal.x) * 4.6 + mod(l, 2.) * .5, vLocal.y * 15.)) - .5;
          float d = length(f);
          float dentro = (1. - smoothstep(.26, .34, d)) * step(.16, vLocal.y);
          normal = normalize(normal + (normalize(vEixo) * f.y + normalize(cross(vEixo, normal)) * f.x) * 1.9 * dentro);
          diffuseColor.rgb *= 1. - .45 * dentro;
        }`],
    ],
  }));
  sombreia(m);
  return m;
}

export function botao(cor, raio = 0.4) {
  const m = new Mesh(torno([[0, 0], [0.95, 0], [1, 0.05], [0.98, 0.1], [0.88, 0.14], [0.74, 0.12], [0.62, 0.06], [0, 0.055]].map(([x, y]) => [x * raio, y * raio * 1.9]), 44), material({ color: cor, roughness: 0.26, envMapIntensity: 1.2 }, {
    chave: 'botao',
    vertex: [['#include <common>', '#include <common>\nvarying vec2 vFuro;'], ['#include <begin_vertex>', `#include <begin_vertex>\nvFuro = position.xz;`]],
    uniforms: { uRaioDoBotao: { value: raio } },
    fragment: [
      ['#include <common>', '#include <common>\nvarying vec2 vFuro; uniform float uRaioDoBotao;'],
      ['#include <color_fragment>', '#include <color_fragment>\n{ float d = length(abs(vFuro) / uRaioDoBotao - .2); diffuseColor.rgb *= mix(.06, 1., smoothstep(.09, .125, d)); }'],
    ],
  }));
  sombreia(m);
  return m;
}
