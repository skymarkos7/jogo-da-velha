// Texturas feitas na hora, pela própria placa de vídeo: nada para baixar.
// Cada uma é um shader pintado uma vez num quadro fora da tela.

import {
  Mesh, OrthographicCamera, PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, SRGBColorSpace, NoColorSpace,
  WebGLRenderTarget, LinearFilter, LinearMipmapLinearFilter,
} from '../../vendor/three.js';
import { GLSL_RUIDO } from './base.js';

const quadro = new PlaneGeometry(2, 2);
const olho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

function pintar(renderizador, fragmento, largura, altura, { cor = false, repete = true } = {}) {
  const alvo = new WebGLRenderTarget(largura, altura, {
    colorSpace: cor ? SRGBColorSpace : NoColorSpace,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  if (repete) alvo.texture.wrapS = alvo.texture.wrapT = RepeatWrapping;
  alvo.texture.anisotropy = Math.min(8, renderizador.capabilities.getMaxAnisotropy());
  const cena = new Scene();
  const m = new ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vUv;\n${GLSL_RUIDO}\n${fragmento}`,
    depthTest: false,
    toneMapped: false,
  });
  cena.add(new Mesh(quadro, m));
  const antes = renderizador.getRenderTarget();
  renderizador.setRenderTarget(alvo);
  renderizador.render(cena, olho);
  renderizador.setRenderTarget(antes);
  m.dispose();
  return alvo.texture;
}

export const FIOS_DO_LINHO = 32;

/** Trama do linho, repetível. RG: inclinação (normal), B: altura, A: tom do fio. */
export function linho(renderizador, tamanho = 1024) {
  return pintar(renderizador, /* glsl */`
    const float N = ${FIOS_DO_LINHO}.;
    float azar(float i, float k) { return sorte(vec2(mod(i, N) * 1.37 + k, k * 3.1 + .5)); }
    // um fio: x atravessa, y corre; devolve altura e tom
    vec2 fio(float i, float x, float y, float par, float k) {
      float g = .78 + .3 * azar(i, k);
      float desvio = (azar(i, k + 5.) - .5) * .16 + .05 * sin(y * 6.28318 / N * (2. + floor(azar(i, k + 9.) * 3.)) + azar(i, k + 2.) * 6.);
      float u = (x - .5 - desvio) / (g * .62);
      if (abs(u) > 1.) return vec2(-1., 0.);
      float onda = .5 + .5 * cos(3.14159 * (y + par));
      float corpo = sqrt(1. - u * u);
      float fibra = ruido(vec2(u * 5. + i * 7., mod(y, N) * 2.6 + i * 3.)) ;
      return vec2(corpo * .42 + onda * .5 + fibra * .07, azar(i, k + 11.) * .7 + fibra * .3);
    }
    vec2 trama(vec2 p) {
      vec2 i = floor(p);
      vec2 a = fio(i.x, fract(p.x), p.y - .5, i.x, 1.);
      vec2 b = fio(i.y, fract(p.y), p.x - .5, i.y + 1., 21.);
      vec2 m = a.x > b.x ? a : b;
      return m.x < 0. ? vec2(0., .1) : m;
    }
    void main() {
      vec2 p = vUv * N;
      float e = .04;
      vec2 c = trama(p);
      float dx = trama(p + vec2(e, 0.)).x - trama(p - vec2(e, 0.)).x;
      float dy = trama(p + vec2(0., e)).x - trama(p - vec2(0., e)).x;
      vec2 n = clamp(-vec2(dx, dy) / (2. * e) * .22, -1., 1.);
      gl_FragColor = vec4(n * .5 + .5, c.x, c.y);
    }`, tamanho, tamanho);
}

/** Madeira clara do bastidor e dos retroses. Veio corre em x. */
export function madeira(renderizador) {
  return pintar(renderizador, /* glsl */`
    void main() {
      vec2 p = vUv;
      float veio = nuvem(vec2(p.x * 7., p.y * 46.) + nuvem(p * vec2(3., 5.)) * 1.6);
      float poro = smoothstep(.62, .9, ruido(vec2(p.x * 46., p.y * 210.)));
      vec3 c = mix(vec3(.60, .345, .155), vec3(.80, .545, .30), smoothstep(.25, .72, veio));
      c = mix(c, vec3(.42, .215, .09), poro * .4);
      c *= .9 + .2 * nuvem(p * vec2(5., 2.) + 9.);
      gl_FragColor = vec4(c, 1.);
    }`, 1024, 256, { cor: true });
}

/** Tábuas pintadas da mesa: cor e relevo, para a área que a câmera alcança. */
export function tabuas(renderizador, { tabuas: n = 9, largura = 2048, altura = 2048 } = {}) {
  const comum = /* glsl */`
    const float N = ${n}.;
    // x corre ao longo da tábua
    vec4 mesa(vec2 uv) {
      float t = uv.y * N, i = floor(t), f = fract(t);
      float azar = sorte(vec2(i, 3.7));
      vec2 p = vec2(uv.x * 14. + azar * 31., uv.y * N * 1.55 + i * 5.3);
      float borda = min(f, 1. - f);
      float fresta = 1. - smoothstep(.006, .017, borda + (ruido(vec2(p.x * 3., i)) - .5) * .008);
      float veio = nuvem(vec2(p.x * .55, p.y * 9.) + nuvem(p * .6) * 1.1);
      float pincel = ruido(vec2(p.x * .9, p.y * 44.)) * .6 + ruido(vec2(p.x * 2.2, p.y * 95.)) * .4;
      // tinta gasta: mais nas quinas das tábuas e onde o veio é alto
      float gasto = nuvem(p * vec2(.75, 1.5) + 11.) + (1. - smoothstep(0., .13, borda)) * .22 + (veio - .5) * .42;
      gasto = smoothstep(.735, .775, gasto + (ruido(p * vec2(9., 30.)) - .5) * .10);
      return vec4(fresta, veio, pincel, gasto) + vec4(0., 0., 0., 0.) * azar;
    }`;
  const cor = pintar(renderizador, `${comum}
    void main() {
      vec4 m = mesa(vUv);
      float i = floor(vUv.y * N);
      vec3 tinta = mix(vec3(.052, .180, .185), vec3(.078, .235, .232), sorte(vec2(i, 8.)));
      tinta *= .84 + .3 * m.z;
      tinta *= .88 + .24 * nuvem(vUv * vec2(9., 17.));
      vec3 lenho = mix(vec3(.20, .115, .062), vec3(.36, .235, .14), m.y);
      vec3 c = mix(tinta, lenho, m.w * .85);
      c *= 1. - m.x * .88;
      gl_FragColor = vec4(c, 1.);
    }`, largura, altura, { cor: true, repete: false });
  const relevo = pintar(renderizador, `${comum}
    float h(vec2 uv) { vec4 m = mesa(uv); return m.z * .16 + m.y * .28 - m.w * .32 - m.x * 1.6; }
    void main() {
      vec2 e = vec2(1. / ${largura}., 1. / ${altura}.);
      vec2 n = vec2(h(vUv + vec2(e.x, 0.)) - h(vUv - vec2(e.x, 0.)), h(vUv + vec2(0., e.y)) - h(vUv - vec2(0., e.y)));
      vec4 m = mesa(vUv);
      gl_FragColor = vec4(normalize(vec3(-n * 1.6, 1.)) * .5 + .5, 1.);
    }`, largura, altura, { repete: false });
  return { cor, relevo };
}
