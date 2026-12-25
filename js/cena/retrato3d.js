// O retrato da Velha no bastidor pequeno. Um disco só: cada ponto-cruz é desenhado no shader a
// partir de uma textura de 60 × 60 (cor da linha + quanto do ponto já foi feito).

import { CircleGeometry, Color, DataTexture, Group, Mesh, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType } from '../../vendor/three.js';
import { CORES, LADO, VAZIO } from '../velha/retrato.js';
import { GLSL_RUIDO, material } from './base.js';
import { aro } from './bastidor.js';

const RGB = Object.fromEntries(Object.entries(CORES).map(([k, c]) => [k, [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))]));
export const PANO_DELA = '#dba23a';

export class Retrato {
  constructor(madeira) {
    this.grupo = new Group();
    this.dados = new Uint8Array(LADO * LADO * 4);
    this.textura = new DataTexture(this.dados, LADO, LADO, RGBAFormat, UnsignedByteType);
    this.textura.colorSpace = SRGBColorSpace;
    this.textura.minFilter = this.textura.magFilter = NearestFilter;
    this.agora = null;
    this.trocas = [];

    const disco = new CircleGeometry(1.01, 96);
    const pano = new Mesh(disco, material({ color: '#ffffff', roughness: 0.82 }, {
      chave: 'retrato',
      uniforms: { uGrafico: { value: this.textura }, uPanoDela: { value: new Color(PANO_DELA) } },
      vertex: [
        ['#include <common>', '#include <common>\nvarying vec2 vP; varying vec3 vEx; varying vec3 vEy;'],
        ['#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xy; vEx = normalMatrix * vec3(1., 0., 0.); vEy = normalMatrix * vec3(0., 1., 0.);'],
      ],
      fragment: [
        ['#include <common>', `#include <common>\nvarying vec2 vP; varying vec3 vEx; varying vec3 vEy; uniform sampler2D uGrafico; uniform vec3 uPanoDela;\n${GLSL_RUIDO}`],
        ['#include <normal_fragment_maps>', /* glsl */`
          {
            vec2 g = vec2(vP.x * .5 + .5, .5 - vP.y * .5) * ${LADO}.;
            vec2 c = floor(g), f = fract(g) - .5;
            vec4 d = texture2D(uGrafico, (c + .5) / ${LADO}.);
            float perto = 1. - smoothstep(.2, .62, max(fwidth(g.x), fwidth(g.y)));
            vec3 ex = normalize(vEx), ey = normalize(vEy);
            float a1 = (f.x + f.y) * .7071, a2 = (f.x - f.y) * .7071; // distância a cada perna do ponto
            const float w = .235;
            float p1 = (1. - smoothstep(w - .05, w + .02, abs(a1))) * step(a2, mix(-.75, .75, clamp(d.a * 2., 0., 1.)));
            float p2 = (1. - smoothstep(w - .05, w + .02, abs(a2))) * step(a1, mix(-.75, .75, clamp(d.a * 2. - 1., 0., 1.)));
            // pano de base: trama de blocos com furo nas quinas
            vec2 q = abs(f);
            float furo = 1. - smoothstep(.05, .17, length(.5 - q));
            float fios = .5 + .5 * sin(g.x * 25.13) * sin(g.y * 25.13);
            vec3 base = uPanoDela * (.80 + .16 * fios * perto + .14 * nuvem(g * .12)) * (1. - .62 * furo * perto);
            vec3 debaixo = mix(base, base * .5, step(.01, d.a) * perto);
            vec3 cor = mix(debaixo, d.rgb * (.60 + .25 * sqrt(max(0., 1. - pow(a1 / w, 2.)))), p1);
            cor = mix(cor, d.rgb * (.74 + .32 * sqrt(max(0., 1. - pow(a2 / w, 2.)))) * (.94 + .12 * smoothstep(.1, .3, abs(a2) / w)), p2);
            vec3 longe = mix(base, d.rgb * .86, smoothstep(0., 1., d.a));
            diffuseColor.rgb = mix(longe, cor, perto);
            vec3 inclina = mix((ex - ey) * a1 / w * p1, (ex + ey) * a2 / w, p2);
            normal = normalize(normal + inclina * .62 * perto);
            float r = length(vP);
            diffuseColor.rgb *= 1. - .5 * smoothstep(.86, 1., r);
          }`],
      ],
    }));
    pano.receiveShadow = true;
    this.moldura = aro({ raio: 1, largura: 0.075, alto: 0.15, base: -0.09, madeira, angulo: Math.PI * 0.5, voltas: 4 });
    this.moldura.rotation.x = Math.PI / 2;
    this.grupo.add(pano, this.moldura);
  }

  /** Borda um gráfico novo: desmancha os pontos que mudaram e refaz com a cor certa. */
  bordar(grafico, ja = false) {
    if (!this.agora || ja) {
      this.trocas = [];
      grafico.forEach((c, i) => this.#ponto(i, c, c === VAZIO ? 0 : 1));
      this.textura.needsUpdate = true;
    } else {
      const agora = performance.now();
      grafico.forEach((c, i) => {
        if (c === this.agora[i]) return;
        this.trocas = this.trocas.filter((t) => t.i !== i);
        this.trocas.push({ i, de: this.agora[i], para: c, t0: agora + ((i * 7919) % 97) * 0.75 + Math.floor(i / LADO) * 1.2 });
      });
    }
    this.agora = grafico.slice();
  }

  #ponto(i, c, quanto) {
    const [r, g, b] = RGB[c] ?? [0, 0, 0];
    this.dados.set([r, g, b, Math.round(quanto * 255)], i * 4);
  }

  /** Devolve true enquanto há ponto sendo trocado. */
  passo(agora) {
    if (!this.trocas.length) return false;
    this.trocas = this.trocas.filter(({ i, de, para, t0 }) => {
      const t = (agora - t0) / 95;
      if (t < 0) return true;
      if (t < 1) this.#ponto(i, de, de === VAZIO ? 0 : 1 - t);
      else if (t < 2) this.#ponto(i, para, para === VAZIO ? 0 : t - 1);
      else { this.#ponto(i, para, para === VAZIO ? 0 : 1); return false; }
      return true;
    });
    this.textura.needsUpdate = true;
    return true;
  }
}
