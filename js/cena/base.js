// O que todas as peças da cena dividem: medidas do bastidor, deformação do pano e luz da janela.
//
// Medidas: 1 unidade ≈ 2,4 cm. O pano fica no plano y = 0 do grupo "bordado"; x para a direita,
// z para perto de quem olha. A mesa fica ALTURA abaixo.

import { ShaderChunk, Vector3, Vector4, MeshStandardMaterial, MeshDepthMaterial, RGBADepthPacking } from '../../vendor/three.js';

export const RAIO = 3.92;       // raio interno do bastidor
export const PASSO = 1.84;      // distância entre o centro de duas casas
export const ALTURA = 0.46;     // altura do pano sobre a mesa
export const BRACO = 0.6;       // meio lado do X
export const ARGOLA = 0.575;    // raio do O

// Colcha: nove retalhos, cada um com seu jogo da velha miúdo.
export const RETALHO = 2.56;     // lado de um retalho
export const CASINHA = 0.77;     // distância entre casas dentro do retalho
export const MIUDO = 0.42;       // escala do bordado miúdo
export const GRAUDO = 1.42;      // escala do bordado que toma o retalho inteiro

const naGrade = (i, passo) => new Vector3(((i % 3) - 1) * passo, 0, (Math.floor(i / 3) - 1) * passo);
/** Centro de uma casa, no plano do pano. */
export const centroDaCasa = (casa) => naGrade(casa, PASSO);
/** Colcha: casa de 0 a 80 (retalho × 9 + casa dentro dele) e centro do retalho. */
export const centroDoRetalho = (r) => naGrade(r, RETALHO);
export const centroDaCasinha = (n) => centroDoRetalho(Math.floor(n / 9)).add(naGrade(n % 9, CASINHA));

// ---------------------------------------------------------------- deformação do pano
// O pano, a grade e todos os pontos passam pela mesma função no vertex shader: se o tecido afunda
// ou franze, a linha vai junto.
export const pano = {
  uPontos: { value: Array.from({ length: 9 }, () => new Vector4()) }, // x: força do X, y: força do O
  uToques: { value: Array.from({ length: 4 }, () => new Vector4(0, 0, 1, 0)) }, // x, z, raio, altura
  uFranzeLinha: { value: new Vector4(-1, 0, 1, 0) }, // de onde até onde passa o fio da vitória
  uFranze: { value: 0 },
};

export const GLSL_PANO = /* glsl */`
uniform vec4 uPontos[9];
uniform vec4 uToques[4];
uniform vec4 uFranzeLinha;
uniform float uFranze;

vec3 deforma(vec3 p) {
  float h = 0.;
#ifdef COLCHA
  // retalho acolchoado: estufa no meio, afunda na costura e nas linhas da grade
  float solto = 1.;
  vec2 casa = clamp(floor(p.xz / ${RETALHO.toFixed(3)} + .5), -1., 1.);
  vec2 q = p.xz - casa * ${RETALHO.toFixed(3)};
  vec2 u = min(abs(q) / ${(RETALHO / 2).toFixed(3)}, 1.);
  h += .19 * pow(max(0., (1. - u.x * u.x) * (1. - u.y * u.y)), .32);
  vec2 g = abs(abs(q) - ${(CASINHA / 2).toFixed(3)});
  vec2 dentroG = 1. - smoothstep(${(CASINHA * 1.38).toFixed(3)}, ${(CASINHA * 1.5).toFixed(3)}, abs(q.yx));
  h -= .05 * (dentroG.x * exp(-g.x * g.x / .005) + dentroG.y * exp(-g.y * g.y / .005));
  vec4 f = uPontos[int(casa.x + 1. + (casa.y + 1.) * 3.)];
  q /= ${GRAUDO.toFixed(3)};
#else
  float r = length(p.xz);
  float solto = 1. - smoothstep(${(RAIO * 0.72).toFixed(3)}, ${(RAIO * 0.985).toFixed(3)}, r);
  vec2 casa = clamp(floor(p.xz / ${PASSO.toFixed(3)} + .5), -1., 1.);
  vec4 f = uPontos[int(casa.x + 1. + (casa.y + 1.) * 3.)];
  vec2 q = p.xz - casa * ${PASSO.toFixed(3)};
#endif

  // cada bordado puxa um pouco o tecido em volta
  vec2 a = abs(q) - ${BRACO.toFixed(3)};
  h -= f.x * .07 * exp(-dot(a, a) / .02);
  h += f.x * .03 * exp(-dot(q, q) / .5);
  float d = length(q);
  h -= f.y * .045 * exp(-pow((d - ${ARGOLA.toFixed(3)}) / .15, 2.));
  h += f.y * .06 * exp(-d * d / .11);

  // agulha furando, dedo encostando
  for (int i = 0; i < 4; i++) {
    vec2 t = p.xz - uToques[i].xy;
    h += uToques[i].w * exp(-dot(t, t) / (uToques[i].z * uToques[i].z));
  }

  // franzido: o fio puxado encurta o pano ao longo da fileira e levanta pregas atravessadas
  if (uFranze > .001) {
    vec2 meio = (uFranzeLinha.xy + uFranzeLinha.zw) * .5;
    vec2 eixo = uFranzeLinha.zw - uFranzeLinha.xy;
    float comp = length(eixo);
    eixo /= comp;
    vec2 v = p.xz - meio;
    float s = dot(v, eixo);
    float t = dot(v, vec2(-eixo.y, eixo.x));
    float perto = exp(-t * t / 2.1) * solto;
    float dentro = 1. - smoothstep(comp * .42, comp * .66, abs(s));
    float torce = sin(t * 1.7 + 1.) * .5 + sin(t * .8 - s * .35) * .55;
    float prega = cos(s * 6.1 + torce) + .35 * cos(s * 10.3 - torce * 1.6 + 1.);
    float aoLado = .35 + .65 * smoothstep(0., .55, abs(t));
    h += uFranze * perto * dentro * (prega * .165 * aoLado - .06);
    p.xz -= eixo * s * .125 * uFranze * perto;
    p.xz -= vec2(-eixo.y, eixo.x) * t * .03 * uFranze * perto;
  }
  p.y += h * solto;
  return p;
}
`;

// ---------------------------------------------------------------- luz da janela
// O sol da tarde entra por um cobogó: o desenho dos furos é calculado no shader, projetado na
// direção da luz, e anda devagar conforme a tarde passa.
export const janela = {
  uSol: { value: new Vector3(-0.62, 0.62, -0.42).normalize() },
  uCobogo: { value: new Vector4(0, 0, 0, 0.36) }, // deslocamento x, z; giro; quanto a sombra come
  uVelha: { value: new Vector3(0, 99, 1) },        // onde está o retrato: ali sempre bate sol
};

const GLSL_COBOGO = /* glsl */`
uniform vec3 uSol;
uniform vec4 uCobogo;
uniform vec3 uVelha;
float furoDoCobogo(vec2 p) {
  // bloco com quatro pétalas em volta de um miolo
  vec2 c = fract(p) - .5;
  vec2 a = abs(c);
  float petala = length(max(a - vec2(.13), 0.)) - .2;
  float nervura = min(a.x, a.y) - .045;
  float miolo = .13 - length(c);
  return max(max(petala, -nervura), miolo);
}
float luzDaJanela(vec3 p) {
  vec2 q = p.xz - uSol.xz / uSol.y * p.y + uCobogo.xy;
  float s = sin(uCobogo.z), c = cos(uCobogo.z);
  q = mat2(c, -s, s, c) * q;
  q = vec2(q.x * .118, q.y * .15 + q.x * .02);
  float d = furoDoCobogo(q);
  float claro = 1. - smoothstep(-.035, .06, d);
  claro = max(claro, 1. - smoothstep(uVelha.z * 1.05, uVelha.z * 1.9, distance(p.xz, uVelha.xy)));
  // sobre o bordado a sombra é mais leve, para a linha nunca sumir
  float forca = mix(uCobogo.w, .86, smoothstep(3.6, 7.5, length(p.xz)));
  return mix(1. - forca, 1., claro);
}
`;

const semLuz = ShaderChunk.lights_fragment_begin;
const comLuz = semLuz.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  `getDirectionalLightInfo( directionalLight, directLight );
   directLight.color *= luzDaJanela( transpose( mat3( viewMatrix ) ) * ( - vViewPosition ) + cameraPosition );`,
);

/**
 * MeshStandardMaterial com a luz da janela e, se pedir, remendos próprios.
 * remendo: { uniforms, vertex: [[de, para]...], fragment: [[de, para]...], chave }
 */
export function material(opcoes, remendo = {}) {
  const m = new MeshStandardMaterial(opcoes);
  if (remendo.defines) m.defines = { ...m.defines, ...remendo.defines };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, janela, remendo.uniforms);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_COBOGO}`)
      .replace('#include <lights_fragment_begin>', comLuz);
    for (const [de, para] of remendo.vertex ?? []) s.vertexShader = s.vertexShader.replace(de, para);
    for (const [de, para] of remendo.fragment ?? []) s.fragmentShader = s.fragmentShader.replace(de, para);
  };
  m.customProgramCacheKey = () => remendo.chave ?? 'liso';
  return m;
}

/** Material de sombra com a mesma deformação de vértices do material visível. */
export function materialDeSombra(remendo) {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  if (remendo.defines) m.defines = { ...remendo.defines };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, remendo.uniforms);
    for (const [de, para] of remendo.sombra ?? remendo.vertex ?? []) s.vertexShader = s.vertexShader.replace(de, para);
  };
  m.customProgramCacheKey = () => `sombra-${remendo.chave}`;
  return m;
}

export const GLSL_RUIDO = /* glsl */`
float sorte(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(sorte(i), sorte(i + vec2(1, 0)), f.x), mix(sorte(i + vec2(0, 1)), sorte(i + vec2(1, 1)), f.x), f.y);
}
float nuvem(vec2 p) { return ruido(p) * .5 + ruido(p * 2.03 + 7.1) * .25 + ruido(p * 4.1 + 3.7) * .125 + ruido(p * 8.3 + 1.9) * .0625; }
`;

// ---------------------------------------------------------------- andamento
export const entre = (a, b, t) => a + (b - a) * t;
export const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const suave = (a, b, v) => { const t = limita((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const freia = (t) => 1 - (1 - t) ** 3;
export const acelera = (t) => t * t * t;
export const vaiEVolta = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
