// O mesmo palco, sem WebGL: bordado em SVG visto de cima e retrato em canvas 2D.
// Aparece primeiro (o jogo abre jogável) e fica de vez quando o aparelho não tem 3D.
// Tem os mesmos métodos de js/cena/palco.js.

import { CORES, LADO, VAZIO } from '../velha/retrato.js';

const NS = 'http://www.w3.org/2000/svg';
const RAIO = 3.92; const PASSO = 1.84; const BRACO = 0.6; const ARGOLA = 0.575;
const RETALHO = 2.56; const CASINHA = 0.77; const MIUDO = 0.42; const GRAUDO = 1.42;
const DOURADO = '#d99a1c';
const RETALHOS = ['#d9d3bd', '#e0b3ac', '#e2c078', '#b9cdb4', '#e3dac4', '#afc9d6', '#e0d3bb', '#c6c3d6', '#e6bdb6'];

const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const naGrade = (i, passo) => [((i % 3) - 1) * passo, (Math.floor(i / 3) - 1) * passo];
const mistura = (cor, com, t) => {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [a, b] = [h(cor), h(com)];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
};
function el(nome, attrs = {}, pai) {
  const e = document.createElementNS(NS, nome);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  pai?.append(e);
  return e;
}

export class Plano {
  constructor({ caixa, lugares, cores, calmo = false }) {
    Object.assign(this, { caixa, lugares, cores: { ...cores }, calmo });
    this.anims = new Set();
    this.pecas = new Map();
    this.foco = { x: 0, z: 0, zoom: 1 };
    this.tabuleiro = 'classico';
    this.svg = el('svg', { class: 'plano-svg', 'aria-hidden': 'true' });
    this.tela = document.createElement('canvas');
    this.moldura = document.createElement('div');
    this.moldura.className = 'plano-retrato';
    this.moldura.append(this.tela);
    caixa.replaceChildren(this.svg, this.moldura);
    this.agora = null;
    this.quadro = this.quadro.bind(this);
    this.montar('classico');
  }

  // -------------------------------------------------------------- desenho fixo

  montar(tabuleiro) {
    this.acabarJa();
    this.tabuleiro = tabuleiro;
    this.foco = { x: 0, z: 0, zoom: 1 };
    this.pecas.clear();
    this.svg.replaceChildren();
    const defs = el('defs', {}, this.svg);
    defs.innerHTML = `
      <pattern id="p-trama" width=".15" height=".15" patternUnits="userSpaceOnUse">
        <rect width=".15" height=".15" fill="#e6d3ab"/>
        <path d="M.0375 0v.075M.1125 .075v.075" stroke="#f1e2c0" stroke-width=".056"/><path d="M0 .1125h.075M.075 .0375h.075" stroke="#d7c293" stroke-width=".056"/>
      </pattern>
      <pattern id="p-tabuas" width="1600" height="150" patternUnits="userSpaceOnUse" patternTransform="rotate(-9)">
        <rect width="1600" height="150" fill="#1f5053"/><rect y="0" width="1600" height="3" fill="#0b2224"/><rect y="3" width="1600" height="2" fill="#3b7172" opacity=".6"/>
        <path d="M0 40h700M300 62h900M900 28h700M100 104h1300M0 126h500M700 122h600" stroke="#2a6164" stroke-width="3" opacity=".6"/>
        <path d="M200 84h500M1000 74h420" stroke="#143e41" stroke-width="2" opacity=".7"/>
      </pattern>
      <pattern id="p-janela" width="330" height="250" patternUnits="userSpaceOnUse" patternTransform="translate(60 20) skewX(-24) rotate(6)">
        <g fill="#ffd48a"><rect x="24" y="16" width="126" height="94" rx="46"/><rect x="180" y="16" width="126" height="94" rx="46"/><rect x="24" y="140" width="126" height="94" rx="46"/><rect x="180" y="140" width="126" height="94" rx="46"/></g>
      </pattern>
      <pattern id="p-sol" width="330" height="250" patternUnits="userSpaceOnUse" patternTransform="translate(-1.1 .5) skewX(-24) rotate(6) scale(.0135)">
        <g fill="#fff4cf"><rect x="24" y="16" width="126" height="94" rx="46"/><rect x="180" y="16" width="126" height="94" rx="46"/><rect x="24" y="140" width="126" height="94" rx="46"/><rect x="180" y="140" width="126" height="94" rx="46"/></g>
      </pattern>
      <filter id="f-janela" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="9"/></filter>
      <filter id="f-sombra" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".16"/></filter>
      <filter id="f-sombrinha" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".045"/></filter>
      <radialGradient id="g-pano" cx=".42" cy=".38" r=".62"><stop offset=".62" stop-color="#3a2a12" stop-opacity="0"/><stop offset="1" stop-color="#3a2a12" stop-opacity=".42"/></radialGradient>
      <linearGradient id="g-aro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eec183"/><stop offset=".5" stop-color="#c78b48"/><stop offset="1" stop-color="#94602a"/></linearGradient>
      <linearGradient id="g-aco" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d979c"/><stop offset=".45" stop-color="#fdfefe"/><stop offset="1" stop-color="#78848a"/></linearGradient>`;
    el('rect', { width: '100%', height: '100%', fill: 'url(#p-tabuas)' }, this.svg);
    el('rect', { width: '100%', height: '100%', fill: 'url(#p-janela)', opacity: '.17', filter: 'url(#f-janela)' }, this.svg);
    this.mundo = el('g', {}, this.svg);
    if (tabuleiro === 'classico') this.#bastidor(); else this.#colcha();
    this.camadaRisco = el('g', {}, this.pano);
    this.camadaPecas = el('g', {}, this.pano);
    this.pregas = el('g', { opacity: 0 }, this.pano);
    this.agulha = el('g', { class: 'agulha' }, this.mundo);
    this.agulha.innerHTML = '<path d="M.16 .2 1.3-1.1" stroke="#000" stroke-width=".09" opacity=".22" filter="url(#f-sombrinha)"/><path d="M0 0 1.18-1.3 1.27-1.22Z" fill="url(#g-aco)" stroke="#5c676c" stroke-width=".012"/><path d="M1.12-1.2 1.24-1.33" stroke="#4a3a12" stroke-width=".034" stroke-linecap="round"/>';
    this.agulha.style.display = 'none';
    this.redimensionar();
  }

  #bastidor() {
    const m = this.mundo;
    el('rect', { x: -4.5, y: -4.5, width: 9.3, height: 9.3, rx: 0.6, fill: '#000', opacity: 0.34, filter: 'url(#f-sombra)', transform: 'rotate(7) translate(.16 .2)' }, m);
    const sobra = el('g', { transform: 'rotate(7)' }, m);
    el('rect', { x: -4.68, y: -4.68, width: 9.36, height: 9.36, rx: 1.1, fill: 'none', stroke: '#f3ecdc', 'stroke-width': 0.27, 'stroke-linecap': 'round', 'stroke-dasharray': '0 .3' }, sobra);
    el('rect', { x: -4.55, y: -4.55, width: 9.1, height: 9.1, rx: 1, fill: 'url(#p-trama)' }, sobra);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.sin(i * 3) * 0.08;
      el('path', { d: `M${Math.cos(a) * 4.1} ${Math.sin(a) * 4.1}L${Math.cos(a + 0.05) * 4.62} ${Math.sin(a + 0.05) * 4.62}`, stroke: i % 2 ? '#fff8e6' : '#5a4622', 'stroke-width': 0.3, opacity: i % 2 ? 0.3 : 0.14, 'stroke-linecap': 'round', filter: 'url(#f-sombrinha)' }, sobra);
    }
    el('circle', { r: RAIO + 0.3, cx: 0.17, cy: 0.22, fill: '#000', opacity: 0.38, filter: 'url(#f-sombra)' }, m);
    this.pano = el('g', { class: 'pano' }, m);
    el('circle', { r: RAIO + 0.05, fill: 'url(#p-trama)' }, this.pano);
    el('circle', { r: RAIO + 0.05, fill: 'url(#p-sol)', opacity: 0.42, filter: 'url(#f-sombra)' }, this.pano);
    const g = PASSO / 2; const l = PASSO * 1.47;
    for (const s of [-g, g]) {
      this.#fio(this.pano, `M${s} ${-l}V${l}`, '#6a6355', 0.085, 0.33);
      this.#fio(this.pano, `M${-l} ${s}H${l}`, '#6a6355', 0.085, 0.33);
    }
    this.vinheta = el('circle', { r: RAIO + 0.05, fill: 'url(#g-pano)', 'pointer-events': 'none' });
    const aro = el('g', {}, m);
    const tarraxa = el('g', { transform: 'rotate(47) translate(0 -4.2)' }, aro);
    tarraxa.innerHTML = '<rect x="-.2" y="-.27" width=".13" height=".46" rx=".03" fill="#b98a35"/><rect x=".07" y="-.27" width=".13" height=".46" rx=".03" fill="#a87a2a"/><rect x="-.36" y="-.2" width=".7" height=".08" rx=".04" fill="#e8c06a"/><rect x=".3" y="-.28" width=".2" height=".24" rx=".05" fill="#c8963f"/>';
    el('circle', { r: RAIO + 0.155, fill: 'none', stroke: 'url(#g-aro)', 'stroke-width': 0.33 }, aro);
    el('circle', { r: RAIO + 0.32, fill: 'none', stroke: '#5e3813', 'stroke-width': 0.022 }, aro);
    el('circle', { r: RAIO - 0.008, fill: 'none', stroke: '#5e3813', 'stroke-width': 0.03 }, aro);
    el('circle', { r: RAIO + 0.1, fill: 'none', stroke: '#fbe0b0', 'stroke-width': 0.05, opacity: 0.55 }, aro);
    this.pano.append(this.vinheta);
  }

  #colcha() {
    const m = this.mundo;
    el('rect', { x: -4.1, y: -4.1, width: 8.5, height: 8.5, rx: 0.2, fill: '#000', opacity: 0.4, filter: 'url(#f-sombra)' }, m);
    this.pano = el('g', { class: 'pano' }, m);
    el('rect', { x: -4.12, y: -4.12, width: 8.24, height: 8.24, rx: 0.14, fill: '#8f2030' }, this.pano);
    this.sombras = [];
    for (let r = 0; r < 9; r++) {
      const [x, y] = naGrade(r, RETALHO);
      const h = RETALHO / 2;
      el('rect', { x: x - h + 0.02, y: y - h + 0.02, width: RETALHO - 0.04, height: RETALHO - 0.04, rx: 0.1, fill: RETALHOS[r] }, this.pano);
      el('rect', { x: x - h + 0.02, y: y - h + 0.02, width: RETALHO - 0.04, height: RETALHO - 0.04, rx: 0.1, fill: 'url(#p-trama)', opacity: 0.22 }, this.pano);
      for (const s of [-CASINHA / 2, CASINHA / 2]) {
        const l = CASINHA * 1.42;
        this.#fio(this.pano, `M${x + s} ${y - l}v${2 * l}`, '#5c584f', 0.045, 0.24);
        this.#fio(this.pano, `M${x - l} ${y + s}h${2 * l}`, '#5c584f', 0.045, 0.24);
      }
      this.sombras.push(el('rect', { x: x - h, y: y - h, width: RETALHO, height: RETALHO, fill: '#10292b', opacity: 0, style: 'transition: opacity .35s' }, this.pano));
    }
    for (const s of [-RETALHO / 2, RETALHO / 2]) {
      const z = Array.from({ length: 45 }, (_, i) => `${i ? 'L' : 'M'}${s + (i % 2 ? 0.06 : -0.06)} ${-3.84 + (i / 44) * 7.68}`).join('');
      const w = Array.from({ length: 45 }, (_, i) => `${i ? 'L' : 'M'}${-3.84 + (i / 44) * 7.68} ${s + (i % 2 ? 0.06 : -0.06)}`).join('');
      for (const d of [z, w]) el('path', { d, fill: 'none', stroke: '#fbf4e4', 'stroke-width': 0.04 }, this.pano);
    }
  }

  // um fio: sombra do lado, cor, e a torção em traços claros
  #fio(pai, d, cor, w, passo = 0) {
    const base = { d, fill: 'none', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    const a = el('path', { ...base, stroke: mistura(cor, '#000000', 0.45), ...(passo ? { 'stroke-dasharray': `${passo - w * 1.5} ${w * 1.5}` } : {}) }, pai);
    const b = el('path', { ...base, stroke: cor, 'stroke-width': w * 0.8, ...(passo ? { 'stroke-dasharray': `${passo - w * 1.5} ${w * 1.5}` } : {}) }, pai);
    const c = el('path', { ...base, stroke: mistura(cor, '#ffffff', 0.42), 'stroke-width': w * 0.5, 'stroke-linecap': 'butt', 'stroke-dasharray': `${w * 0.36} ${w * 0.62}`, opacity: 0.6 }, pai);
    return [a, b, c];
  }

  redimensionar() {
    const p = this.lugares.pano.getBoundingClientRect();
    const meio = this.tabuleiro === 'colcha' ? 4.3 : 4.32;
    this.s = (p.width / 2 / meio) * this.foco.zoom;
    this.cx = p.left + p.width / 2 - this.foco.x * this.s;
    this.cy = p.top + p.height / 2 - this.foco.z * this.s;
    this.mundo.setAttribute('transform', `translate(${this.cx} ${this.cy}) scale(${this.s})`);
    const v = this.lugares.velha.getBoundingClientRect();
    Object.assign(this.moldura.style, { left: `${v.left}px`, top: `${v.top}px`, width: `${v.width}px`, height: `${v.height}px` });
    const lado = Math.max(LADO * 2, Math.round(v.width * 0.9 * Math.min(2, devicePixelRatio || 1)));
    if (this.tela.width !== lado) { this.tela.width = this.tela.height = lado; if (this.agora) { const g = this.agora; this.agora = null; this.retratar(g); } }
  }

  casas() {
    const n = this.tabuleiro === 'colcha' ? 81 : 9;
    const l = (this.tabuleiro === 'colcha' ? CASINHA : PASSO) * this.s;
    return Array.from({ length: n }, (_, i) => { const [x, y] = this.#centro(i); return { x: this.cx + x * this.s - l / 2, y: this.cy + y * this.s - l / 2, l, a: l }; });
  }

  #centro(c) {
    if (this.tabuleiro !== 'colcha') return naGrade(c, PASSO);
    const [x, y] = naGrade(Math.floor(c / 9), RETALHO); const [i, j] = naGrade(c % 9, CASINHA);
    return [x + i, y + j];
  }

  // -------------------------------------------------------------- tempo

  #animar(dur, passo, atraso = 0) {
    return new Promise((resolve) => {
      if (this.calmo) { passo(1); resolve(); return; }
      this.anims.add({ t0: performance.now() + atraso, dur, passo, resolve });
      if (!this.rodando) { this.rodando = true; requestAnimationFrame(this.quadro); }
    });
  }

  quadro() {
    const t = performance.now();
    for (const a of [...this.anims]) {
      if (t < a.t0) continue;
      const p = limita((t - a.t0) / a.dur);
      a.passo(p);
      if (p >= 1 && this.anims.delete(a)) a.resolve();
    }
    if (this.anims.size) requestAnimationFrame(this.quadro); else this.rodando = false;
  }

  acabarJa() { for (const a of [...this.anims]) { a.passo(1); if (this.anims.delete(a)) a.resolve(); } }

  // -------------------------------------------------------------- pontos

  #peca(id, marca, x, y, escala, cor, pontos, guia) {
    this.#tirar(id);
    const g = el('g', { transform: `translate(${x} ${y}) scale(${escala})` }, this.camadaPecas);
    const sombra = el('g', { filter: 'url(#f-sombrinha)', opacity: 0.3, transform: 'translate(.05 .075)' }, g);
    const fios = pontos.map(({ d, ordem, w }) => {
      const so = el('path', { d, fill: 'none', stroke: '#000', 'stroke-width': w, pathLength: 1, 'stroke-dasharray': '1 1' }, sombra);
      const [a, b, c] = this.#fio(g, d, cor, w);
      for (const f of [a, b]) { f.setAttribute('pathLength', 1); f.setAttribute('stroke-dasharray', '1 1'); }
      return { ordem, cheios: [so, a, b], torcao: c };
    });
    const peca = { id, g, marca, x, y, escala, fios, guia, total: Math.max(...pontos.map((p) => p.ordem)) + 1 };
    this.pecas.set(id, peca);
    this.#mostrar(peca, 0);
    return peca;
  }

  #mostrar(peca, p, comAgulha) {
    const v = p * peca.total;
    for (const f of peca.fios) {
      const l = limita(v - f.ordem);
      f.cheios.forEach((x) => { x.setAttribute('stroke-dashoffset', 1 - l); x.style.visibility = l > 0 ? 'visible' : 'hidden'; });
      f.torcao.style.visibility = l >= 1 ? 'visible' : 'hidden';
    }
    if (!comAgulha) return;
    if (p >= 1) { this.agulha.style.display = 'none'; return; }
    const [x, y] = peca.guia(v);
    this.agulha.style.display = '';
    const pulo = Math.sin((v % 1) * Math.PI);
    this.agulha.setAttribute('transform', `translate(${peca.x + (x + pulo * 0.1) * peca.escala} ${peca.y + (y - pulo * 0.22) * peca.escala}) rotate(${pulo * 9})`);
  }

  #tirar(id) { this.pecas.get(id)?.g.remove(); this.pecas.delete(id); }

  #receita(marca) {
    if (marca === 'X') {
      const b = BRACO; const pontos = [];
      const pernas = [[-b, b, b, -b], [b, b, -b, -b]];
      pernas.forEach(([x0, y0, x1, y1], ordem) => {
        for (let f = -1.5; f <= 1.5; f++) {
          const nx = Math.sign(y1 - y0) * f * 0.083 * -1; const ny = Math.sign(x1 - x0) * f * 0.083;
          pontos.push({ ordem, w: 0.125, d: `M${x0 + nx * 0.45} ${y0 + ny * 0.45}C${x0 * 0.6 + nx * 1.3} ${y0 * 0.6 + ny * 1.3} ${x1 * 0.6 + nx * 1.3} ${y1 * 0.6 + ny * 1.3} ${x1 + nx * 0.45} ${y1 + ny * 0.45}` });
        }
      });
      return [pontos, (v) => { const i = Math.min(1, Math.floor(v)); const t = v - i; const [x0, y0, x1, y1] = pernas[i]; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; }];
    }
    const N = 10; const passo = (Math.PI * 2) / N;
    const em = (a, r) => `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`;
    const pontos = Array.from({ length: N }, (_, ordem) => {
      const a = -Math.PI / 2 + ordem * passo;
      return { ordem, w: 0.118, d: `M${em(a, ARGOLA)}C${em(a + passo * 0.3, ARGOLA + 0.17)} ${em(a + passo * 1.1, ARGOLA + 0.2)} ${em(a + passo * 1.16, ARGOLA)}C${em(a + passo * 1.1, ARGOLA - 0.2)} ${em(a + passo * 0.3, ARGOLA - 0.17)} ${em(a, ARGOLA)}` };
    });
    return [pontos, (v) => { const a = -Math.PI / 2 + (v + 0.5) * passo; return [Math.cos(a) * ARGOLA, Math.sin(a) * ARGOLA]; }];
  }

  bordar(casa, marca, { dela = false } = {}) {
    this.riscar(null);
    const [x, y] = this.#centro(casa);
    const peca = this.#peca(`c${casa}`, marca, x, y, this.tabuleiro === 'colcha' ? MIUDO : 1, this.cores[marca], ...this.#receita(marca));
    return this.#animar(dela ? 860 : 680, (p) => this.#mostrar(peca, p, true));
  }

  async desbordar(casa, { rapido = false } = {}) {
    const peca = this.pecas.get(`c${casa}`);
    if (!peca) return;
    await this.#animar(rapido ? 320 : 420, (p) => this.#mostrar(peca, 1 - p * 0.999, false));
    if (this.pecas.get(`c${casa}`) === peca) this.#tirar(`c${casa}`);
  }

  afrouxar(casa) { for (const [id, p] of this.pecas) if (id[0] === 'c') p.g.setAttribute('opacity', casa != null && id === `c${casa}` ? 0.42 : 1); }

  async tomar(r, marca) {
    for (let i = 0; i < 9; i++) this.desbordar(r * 9 + i, { rapido: true });
    const [x, y] = naGrade(r, RETALHO);
    const peca = marca === 'V' ? this.#peca(`g${r}`, 'V', x, y, 1, DOURADO, ...this.#alinhavoEmRoda(0.98, 12)) : this.#peca(`g${r}`, marca, x, y, GRAUDO, this.cores[marca], ...this.#receita(marca));
    await this.#animar(700, (p) => this.#mostrar(peca, p, marca !== 'V'));
  }

  #alinhavoEmRoda(R, n) {
    const em = (t) => { const a = -Math.PI * 0.75 + t * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; };
    const pontos = Array.from({ length: n }, (_, i) => ({ ordem: i, w: 0.12, d: `M${em((i + 0.15) / n)}L${em((i + 0.85) / n)}` }));
    return [pontos, (v) => em(v / n)];
  }

  async vencer(linha, marca) {
    const passo = this.tabuleiro === 'colcha' ? RETALHO : PASSO;
    const [a, , b] = linha.map((c) => naGrade(c, passo));
    const comp = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / comp, (b[1] - a[1]) / comp];
    const [p0, p1] = [[a[0] - d[0] * 0.86, a[1] - d[1] * 0.86], [b[0] + d[0] * 0.86, b[1] + d[1] * 0.86]];
    const n = Math.round((comp + 1.72) / 0.74);
    const em = (t) => [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
    const pontos = Array.from({ length: n }, (_, i) => ({ ordem: i, w: 0.15, d: `M${em((i + 0.14) / n)}L${em((i + 0.86) / n)}` }));
    const peca = this.#peca('vitoria', marca, 0, 0, 1, DOURADO, pontos, (v) => em(v / n));
    await this.#animar(700, (p) => this.#mostrar(peca, p, true));
    this.pregas.replaceChildren();
    for (let i = 0; i <= n * 2; i++) {
      const [x, y] = em(i / (n * 2));
      const c = 0.75 + 0.35 * Math.sin(i * 2.3);
      el('path', { d: `M${x - d[1] * 0.12} ${y + d[0] * 0.12}l${-d[1] * c} ${d[0] * c}M${x + d[1] * 0.12} ${y - d[0] * 0.12}l${d[1] * c} ${-d[0] * c}`, stroke: i % 2 ? '#fffaf0' : '#4a3512', 'stroke-width': 0.13, 'stroke-linecap': 'round', opacity: i % 2 ? 0.75 : 0.42, filter: 'url(#f-sombrinha)' }, this.pregas);
    }
    this.camadaPecas.before(this.pregas);
    await this.#animar(500, (p) => { this.pregas.setAttribute('opacity', 1 - (1 - p) ** 3); });
  }

  async deuVelha() {
    if (this.tabuleiro === 'colcha') return;
    const peca = this.#peca('roda', 'O', 0, 0, 1, DOURADO, ...this.#alinhavoEmRoda(3.6, 32));
    await this.#animar(1200, (p) => this.#mostrar(peca, p, true));
  }

  async soltarFio() {
    for (const id of ['vitoria', 'roda']) {
      const x = this.pecas.get(id);
      if (x) await this.#animar(300, (p) => { this.#mostrar(x, 1 - p, false); this.pregas.setAttribute('opacity', 1 - p); });
      this.#tirar(id);
    }
    this.pregas.replaceChildren();
  }

  async limpar() {
    this.acabarJa();
    this.afrouxar(null);
    await this.soltarFio();
    await Promise.all([...this.pecas.values()].map((x, i) => this.#animar(340, (p) => this.#mostrar(x, 1 - p, false), i * 24).then(() => { if (this.pecas.get(x.id) === x) this.#tirar(x.id); })));
  }

  por({ marcas = [], grandes = [], frouxa = null, vitoria = null, roda = false } = {}) {
    this.acabarJa();
    const antes = this.calmo;
    this.calmo = true;
    for (const id of [...this.pecas.keys()]) this.#tirar(id);
    this.pregas.replaceChildren();
    marcas.forEach(([c, m]) => this.bordar(c, m));
    grandes.forEach(([r, m]) => this.tomar(r, m));
    if (frouxa != null) this.afrouxar(frouxa);
    if (vitoria) this.vencer(vitoria.linha, vitoria.marca);
    if (roda) this.deuVelha();
    this.calmo = antes;
  }

  // -------------------------------------------------------------- outros

  riscar(casa, marca) {
    this.camadaRisco.replaceChildren();
    if (casa == null) return;
    const [x, y] = this.#centro(casa);
    const g = el('g', { transform: `translate(${x} ${y}) scale(${this.tabuleiro === 'colcha' ? MIUDO : 1})`, fill: 'none', stroke: '#2f5fa8', 'stroke-width': 0.05, 'stroke-dasharray': '.12 .08', opacity: 0.75 }, this.camadaRisco);
    if (marca === 'X') el('path', { d: `M${-BRACO} ${BRACO}L${BRACO} ${-BRACO}M${BRACO} ${BRACO}L${-BRACO} ${-BRACO}` }, g); else el('circle', { r: ARGOLA }, g);
  }

  ativar(quais) { this.sombras?.forEach((s, i) => s.setAttribute('opacity', !quais || quais.includes(i) ? 0 : 0.5)); }

  focar(r) {
    const [x, z] = r == null ? [0, 0] : naGrade(r, RETALHO);
    const de = { ...this.foco };
    const para = r == null ? { x: 0, z: 0, zoom: 1 } : { x: x * 0.86, z: z * 0.86, zoom: 1.85 };
    return this.#animar(420, (p) => { const t = p * p * (3 - 2 * p); for (const k of ['x', 'z', 'zoom']) this.foco[k] = de[k] + (para[k] - de[k]) * t; this.redimensionar(); });
  }

  linhaDe(marca, cor) {
    this.cores[marca] = cor;
    const situacao = [...this.pecas.values()].filter((p) => p.marca === marca && /^[cg]/.test(p.id));
    const antes = this.calmo;
    this.calmo = true;
    situacao.forEach((p) => (p.id[0] === 'c' ? this.bordar(+p.id.slice(1), marca) : this.tomar(+p.id.slice(1), marca)));
    this.calmo = antes;
  }

  retratar(grafico) {
    const c = this.tela.getContext('2d');
    const lado = this.tela.width / LADO;
    grafico.forEach((cor, i) => {
      if (this.agora && this.agora[i] === cor) return;
      // quadradinhos em pixels inteiros: um ponto nunca deixa resto no vizinho
      const x = Math.round((i % LADO) * lado); const y = Math.round(Math.floor(i / LADO) * lado);
      const l = Math.round(((i % LADO) + 1) * lado) - x; const a = Math.round((Math.floor(i / LADO) + 1) * lado) - y;
      c.save();
      c.beginPath(); c.rect(x, y, l, a); c.clip();
      this.#cruz(c, cor, x, y, l);
      c.restore();
    });
    this.agora = grafico.slice();
  }

  #cruz(c, cor, x, y, l) {
    c.fillStyle = '#cf952f';
    c.fillRect(x, y, l + 1, l + 1);
    if (cor === VAZIO) { c.fillStyle = 'rgba(90,55,5,.35)'; c.fillRect(x, y, Math.max(1, l * 0.18), Math.max(1, l * 0.18)); return; }
    c.fillStyle = mistura(CORES[cor], '#000000', 0.32);
    c.fillRect(x, y, l + 1, l + 1);
    c.lineWidth = l * 0.42;
    c.lineCap = 'round';
    const m = l * 0.2;
    c.strokeStyle = mistura(CORES[cor], '#000000', 0.14);
    c.beginPath(); c.moveTo(x + m, y + l - m); c.lineTo(x + l - m, y + m); c.stroke();
    c.strokeStyle = CORES[cor];
    c.beginPath(); c.moveTo(x + m, y + m); c.lineTo(x + l - m, y + l - m); c.stroke();
  }

  sacudir() { if (!this.calmo) this.moldura.animate([{ rotate: '0deg' }, { rotate: '3deg' }, { rotate: '-3deg' }, { rotate: '2deg' }, { rotate: '-2deg' }, { rotate: '0deg' }], { duration: 900 }); }

  vez() {}
  ponteiro() {}
  pensar(casa, marca) { this.riscar(casa, marca); }
  fechar() { this.acabarJa(); }
}
