// O palco em 3D: monta a mesa, enquadra tudo conforme os espaços que o CSS reservou e sabe
// bordar, desmanchar, franzir. Não conhece regra nenhuma: quem manda é js/principal.js.
// A versão sem WebGL (js/pano/plano.js) tem estes mesmos métodos.

import {
  BackSide, Color, DirectionalLight, FrontSide, Group, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PMREMGenerator, PerspectiveCamera,
  BoxGeometry, Scene, Vector2, Vector3, WebGLRenderer,
} from '../../vendor/three.js';
import {
  ALTURA, GRAUDO, MIUDO, PASSO, CASINHA, RAIO, RETALHO, centroDaCasa, centroDaCasinha, centroDoRetalho, freia, janela, limita, pano, suave, vaiEVolta,
} from './base.js';
import { linho as pintarLinho, madeira as pintarMadeira, tabuas } from './texturas.js';
import { colcha as ativosDaColcha, colchaDeRetalhos, linhoNoBastidor, risco, sobraDoPano } from './tecido.js';
import { aro } from './bastidor.js';
import { botao, caneca, dedal, deitar, retros, tampo, tesourinha } from './mesa.js';
import { Agulha, caminhoDeAlinhavo, caminhoDoO, caminhoDoX } from './agulha.js';
import {
  fioDaVitoria, geometriaDaGrade, geometriaDasEmendas, geometriaDasGradinhas, geometriaDoO, geometriaDoX, malhaDeLinha, materialDeLinha, roda,
} from './linha.js';
import { Retrato } from './retrato3d.js';

const INCLINA = 0.47;          // câmera: ângulo a partir da vertical
const DISTANCIA = 25;
const SOLTO = new Vector3(0.5, 0.8, 0.45).normalize();
const DOURADO = '#e8ad2a';
const emRoda = (raio) => (t) => { const a = -Math.PI * 0.75 + t * Math.PI * 2; return [Math.cos(a) * raio, Math.sin(a) * raio, -Math.sin(a), Math.cos(a)]; };

export class Palco {
  constructor({ canvas, lugares, cores, todasAsCores, calmo = false, forcar = false, aoDesistir }) {
    Object.assign(this, { canvas, lugares, cores: { ...cores }, todasAsCores, calmo, forcar, aoDesistir });
    const r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r = r;
    r.toneMapping = NeutralToneMapping;
    r.toneMappingExposure = 1.02;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.setClearColor('#123335');

    this.cena = new Scene();
    this.camera = new PerspectiveCamera(20, 1, 6, 70);
    this.foco = { x: 0, z: 0, zoom: 1 };
    this.balanco = new Vector2();
    this.balancoAlvo = new Vector2();
    this.nitidez = 1;
    this.anims = new Set();
    this.pecas = new Map();
    this.tabuleiro = 'classico';
    this.ate = 0;
    this.nasceu = performance.now();
    this.medidas = [];

    this.#ambiente();
    const pequena = Math.min(innerWidth, innerHeight) < 600;
    this.texLinho = pintarLinho(r, pequena ? 768 : 1024);
    this.texMadeira = pintarMadeira(r);
    this.tampo = tampo(tabuas(r, { largura: pequena ? 1024 : 2048, altura: pequena ? 1024 : 2048 }));
    this.cena.add(this.tampo);

    // o jogo clássico: bastidor, pano esticado, sobra, grade
    this.bastidor = new Group();
    this.linhoTeso = linhoNoBastidor(this.texLinho);
    const grade = malhaDeLinha(geometriaDaGrade(), materialDeLinha('#5d574b', { brilho: 0.5 }));
    grade.u.uAv.value = 99;
    this.bastidor.add(this.linhoTeso, ...sobraDoPano(this.texLinho), aro({ raio: RAIO, largura: 0.31, alto: 0.6, base: -0.42, madeira: this.texMadeira, angulo: Math.PI * 0.27 }), grade);
    this.cena.add(this.bastidor);

    this.geo = { X: geometriaDoX(), O: geometriaDoO() };
    this.caminho = { X: caminhoDoX(), O: caminhoDoO() };
    this.agulhas = { X: new Agulha(this.cena, cores.X), O: new Agulha(this.cena, cores.O) };
    this.agulhas.X.por(this.#descanso('X')[0], this.#descanso('X')[1]);
    this.agulhas.O.por(this.#descanso('O')[0], this.#descanso('O')[1]);
    this.agulhas.X.assentar();
    this.agulhas.O.assentar();

    this.retrato = new Retrato(this.texMadeira);
    this.cena.add(this.retrato.grupo);
    this.#coisas();

    // peças com brilho próprio (metal, esmalte, café) precisam do reflexo no próprio material
    this.cena.traverse(({ material: m }) => { if (m?.envMapIntensity > 1) m.envMap = this.reflexo; });

    this.quadro = this.quadro.bind(this);
    this.montar('classico');
    this.redimensionar();
  }

  // -------------------------------------------------------------- luz

  #ambiente() {
    // o que a mesa reflete: varanda na sombra, com a janela clara à esquerda
    const sala = new Scene();
    const caixa = (w, h, d, x, y, z, cor, forca, lado) => {
      const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca), side: lado ?? FrontSide }));
      m.position.set(x, y, z);
      sala.add(m);
    };
    caixa(20, 12, 20, 0, 4, 0, '#7f8d92', 0.62, BackSide);
    caixa(20, 0.1, 20, 0, -1.9, 0, '#8a7a5c', 0.5);
    caixa(4, 0.1, 2.6, 1.4, 9.6, -6.4, '#ffe9c8', 3.2);
    caixa(0.1, 5, 8, -9.6, 5, -3, '#ffdca4', 9);
    caixa(7, 3.5, 0.1, -3, 6, -9.6, '#ffe6c0', 5);
    caixa(5, 0.1, 5, 4, 9.6, 3, '#dfe9ee', 1.6);
    const gerador = new PMREMGenerator(this.r);
    this.reflexo = gerador.fromScene(sala, 0.05).texture;
    this.cena.environment = this.reflexo;
    this.cena.environmentIntensity = 0.62;
    gerador.dispose();

    this.sol = new DirectionalLight('#ffd9a3', 4.5);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.radius = 2.6;
    this.sol.shadow.bias = -0.0005;
    this.sol.shadow.normalBias = 0.018;
    this.cena.add(this.sol, this.sol.target);
    janela.uCobogo.value.set(1.4, 2.7, 0.22, 0.34);
    this.janelaDe = janela.uCobogo.value.clone();
  }

  /** A tarde anda: a luz escorrega pela mesa e esquenta aos poucos. */
  #tarde(agora) {
    const min = limita((agora - this.nasceu) / 60000, 0, 40);
    janela.uCobogo.value.x = this.janelaDe.x - min * 0.16;
    janela.uCobogo.value.y = this.janelaDe.y - min * 0.05;
    this.sol.color.setRGB(1, 0.70 - min * 0.004, 0.375 - min * 0.0045);
  }

  // -------------------------------------------------------------- coisas da mesa

  #coisas() {
    this.usando = { X: deitar(retros(this.cores.X, this.texMadeira), 0.42), O: deitar(retros(this.cores.O, this.texMadeira), 2.62) };
    this.monte = this.todasAsCores.map((c, i) => deitar(retros(c.cor, this.texMadeira), [0.1, 0.02, 0.18, -0.06, 0.12, 0.05][i % 6]));
    this.caneca = caneca();
    this.tesoura = tesourinha();
    this.dedal = dedal();
    this.botoes = [botao('#efe8d8', 0.36), botao('#c23a4a', 0.27), botao('#d99a2b', 0.31)];
    this.cena.add(this.usando.X, this.usando.O, ...this.monte, this.caneca, this.tesoura, this.dedal, ...this.botoes);
  }

  /** Altura do tampo: a colcha é fina, então a mesa sobe para perto dela. */
  get #chao() { return this.tabuleiro === 'classico' ? -ALTURA : -0.13; }

  #arrumar() {
    const { w, h } = this;
    const larga = w >= 1200 && h >= 600 && w > h; // a mesma conta do estilo.css: cesta aberta ao lado
    const classico = this.tabuleiro === 'classico';
    const chao = this.#chao;
    const por = (o, x, alto, z, giro, escala = 1) => { o.position.set(x, chao + alto, z); o.rotation.y = giro; o.scale.setScalar(escala); };

    // os dois retroses em uso ficam nos cantos do pano; na colcha, ao lado dela
    this.usando.X.visible = this.usando.O.visible = classico || larga;
    if (classico) {
      por(this.usando.O, -3.62, 0.15, 4.0, 2.62, 0.88);
      if (larga) por(this.usando.X, 3.95, 0.15, -3.86, -0.6, 0.88); else por(this.usando.X, 3.72, 0.15, 3.9, 0.42, 0.88);
    } else {
      por(this.usando.O, -4.95, 0, 3.1, 1.48, 0.88);
      por(this.usando.X, 4.95, 0, -2.9, 1.66, 0.88);
    }

    // a prateleira da cesta: um retrós em cima de cada opção de linha
    const vagas = larga ? this.lugares.linhas() : [];
    this.monte.forEach((m, i) => {
      const r = vagas[i];
      m.visible = !!r?.width;
      if (!m.visible) return;
      let s = 0.5;
      for (let k = 0; k < 2; k++) {
        const c = this.#naMesa(r.left + r.width / 2, r.top + r.height * 0.47, chao + 0.45 * s);
        por(m, c.x, 0, c.z, Math.PI / 2 + [0.05, -0.07, 0.03, -0.04, 0.08, -0.02][i], s);
        s = r.height / (1.72 * this.#pixels(c));
      }
    });

    this.tesoura.visible = larga && classico;
    por(this.tesoura, 3.5, 0.25, 3.42, 2.3, 0.72);
    this.dedal.visible = larga;
    if (classico) por(this.dedal, -3.95, 0.1, -3.62, 0, 0.9); else por(this.dedal, -4.95, 0, 1.6, 0, 0.9);
    const [a, b, c] = this.botoes;
    for (const x of this.botoes) x.visible = larga;
    const meio = this.lugares.pano.getBoundingClientRect();
    const cx = meio.left + meio.width / 2;
    [[a, cx + 86, 38], [b, cx + 148, 30], [c, cx - 96, h - 30]].forEach(([o, x, y]) => { const q = this.#naMesa(x, y); por(o, q.x, 0, q.z, x); });

    // o café, no que sobra embaixo da cesta
    const fim = this.lugares.fim.getBoundingClientRect();
    const u = this.#pixels(this.#naMesa(w - 100, h - 100));
    this.caneca.visible = larga && h - fim.bottom > u * 1.15;
    const q = this.#naMesa(w - 20 - u * 0.93, Math.max(h - u * 1.1, fim.bottom + u * 1.7));
    por(this.caneca, q.x, 0, q.z, 2.5, 0.7);
  }

  // -------------------------------------------------------------- enquadramento

  redimensionar() {
    this.w = innerWidth;
    this.h = innerHeight;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * this.nitidez);
    this.r.setSize(this.w, this.h, false);
    this.#enquadrar();
    this.#porRetrato();
    this.#arrumar();
    this.#porSol();
    this.sombraVelha = true;
    this.acordar();
  }

  #enquadrar() {
    const p = this.lugares.pano.getBoundingClientRect();
    const meio = this.tabuleiro === 'colcha' ? 4.5 : 4.36;
    const porUnidade = (p.width / 2 / meio) * this.foco.zoom;
    const c = this.camera;
    c.fov = (Math.atan(this.h / 2 / (porUnidade * DISTANCIA)) * 360) / Math.PI;
    c.aspect = this.w / this.h;
    const alvo = new Vector3(this.foco.x, 0, this.foco.z);
    c.position.set(alvo.x + this.balanco.x * 0.9, Math.cos(INCLINA) * DISTANCIA, alvo.z + Math.sin(INCLINA) * DISTANCIA + this.balanco.y * 0.7);
    c.lookAt(alvo);
    c.setViewOffset(this.w, this.h, this.w / 2 - (p.left + p.width / 2), this.h / 2 - (p.top + p.height / 2), this.w, this.h);
    c.updateMatrixWorld();
  }

  #naTela(v) {
    const p = v.clone().project(this.camera);
    return [(p.x + 1) / 2 * this.w, (1 - p.y) / 2 * this.h];
  }

  /** Quantos pixels vale uma unidade do mundo perto de um ponto. */
  #pixels(c) { return Math.abs(this.#naTela(c.clone().add(new Vector3(1, 0, 0)))[0] - this.#naTela(c)[0]); }

  #naMesa(x, y, altura = this.#chao) {
    const d = new Vector3((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    return this.camera.position.clone().addScaledVector(d, (altura - this.camera.position.y) / d.y);
  }

  #porRetrato() {
    const v = this.lugares.velha.getBoundingClientRect();
    const g = this.retrato.grupo;
    const inclina = 0.3;
    let escala = 1.6;
    for (let i = 0; i < 3; i++) {
      const alto = this.#chao + 0.12 * escala + Math.sin(inclina) * escala * 1.08;
      const c = this.#naMesa(v.left + v.width / 2, v.top + v.height / 2, alto);
      g.position.copy(c);
      escala = v.width / 2 / 1.09 / this.#pixels(c);
    }
    g.scale.setScalar(escala);
    janela.uVelha.value.set(g.position.x, g.position.z, escala);
    this.giroDoRetrato = -Math.PI / 2 + inclina;
    g.rotation.set(this.giroDoRetrato, 0, 0);
  }

  #porSol() {
    const cantos = [[0, 0], [this.w, 0], [0, this.h], [this.w, this.h]].map(([x, y]) => this.#naMesa(x, y));
    const meio = cantos.reduce((s, c) => s.add(c), new Vector3()).multiplyScalar(0.25);
    const r = Math.min(13.5, Math.max(...cantos.map((c) => c.distanceTo(meio))) * 1.02);
    this.tampo.position.set(meio.x, this.#chao, meio.z);
    this.sol.target.position.copy(meio);
    this.sol.position.copy(meio).addScaledVector(janela.uSol.value, 24);
    const s = this.sol.shadow.camera;
    s.left = s.bottom = -r;
    s.right = s.top = r;
    s.near = 4;
    s.far = 44;
    s.updateProjectionMatrix();
  }

  /** Onde cada casa cai na tela, em pixels: é aí que ficam os botões de verdade. */
  casas() {
    const n = this.tabuleiro === 'colcha' ? 81 : 9;
    const meio = (this.tabuleiro === 'colcha' ? CASINHA : PASSO) / 2;
    return Array.from({ length: n }, (_, i) => {
      const c = this.#centro(i);
      const [x0] = this.#naTela(new Vector3(c.x - meio, 0, c.z));
      const [x1] = this.#naTela(new Vector3(c.x + meio, 0, c.z));
      const [, y0] = this.#naTela(new Vector3(c.x, 0, c.z - meio));
      const [, y1] = this.#naTela(new Vector3(c.x, 0, c.z + meio));
      return { x: x0, y: y0, l: x1 - x0, a: y1 - y0 };
    });
  }

  #centro(casa) { return this.tabuleiro === 'colcha' ? centroDaCasinha(casa) : centroDaCasa(casa); }
  get #escala() { return this.tabuleiro === 'colcha' ? MIUDO : 1; }

  // -------------------------------------------------------------- tempo

  acordar(ms = 500) {
    this.ate = Math.max(this.ate, performance.now() + ms);
    if (this.rodando || document.hidden || this.desistiu) return;
    this.rodando = true;
    this.ultimo = performance.now();
    requestAnimationFrame(this.quadro);
  }

  quadro() {
    const agora = performance.now();
    const real = agora - this.ultimo;
    const dt = Math.min(real / 1000, 0.1);
    this.ultimo = agora;
    let mexeu = this.sombraVelha;
    this.sombraVelha = false;

    for (const a of [...this.anims]) {
      const p = limita((agora - a.t0) / a.dur);
      if (agora < a.t0) continue;
      a.passo(p);
      mexeu = true;
      if (p >= 1) this.#encerra(a);
    }
    this.#agulhasLivres();
    for (const k of ['X', 'O']) if (this.agulhas[k].linha.visible && this.agulhas[k].passo(dt)) { mexeu = true; this.ate = Math.max(this.ate, agora + 60); }

    if (this.retrato.passo(agora)) this.ate = Math.max(this.ate, agora + 60);
    this.balanco.lerp(this.balancoAlvo, 1 - Math.exp(-dt * 3));
    if (this.balanco.distanceTo(this.balancoAlvo) > 0.004) this.ate = Math.max(this.ate, agora + 60);
    this.#enquadrar();
    this.#tarde(agora);
    const vapor = this.caneca.userData.vapor;
    vapor.quaternion.copy(this.caneca.quaternion).invert().multiply(this.camera.quaternion);
    vapor.material.uniforms.uT.value = agora / 1000;

    this.r.shadowMap.needsUpdate = mexeu;
    this.r.render(this.cena, this.camera);
    this.aoPintar?.();
    this.#medir(real, agora);

    if ((agora < this.ate || this.anims.size) && !document.hidden) requestAnimationFrame(this.quadro);
    else this.rodando = false;
  }

  /** Aparelho sofrendo? Primeiro menos pixels; se nem assim, avisa para trocar pelo bordado plano. */
  #medir(ms, agora) {
    if (this.forcar || agora - this.nasceu < 2500) return;
    this.medidas.push(ms);
    if (this.medidas.length < 24) return;
    const meio = this.medidas.sort((a, b) => a - b)[12];
    this.medidas = [];
    if (meio > 36 && this.nitidez > 0.5) { this.nitidez = Math.max(0.5, this.nitidez * 0.78); this.redimensionar(); } else if (meio > 180) { this.desistiu = true; this.aoDesistir?.(); }
  }

  #animar(dur, passo, atraso = 0) {
    return new Promise((resolve) => {
      if (this.calmo) { passo(1); this.sombraVelha = true; this.acordar(); resolve(); return; }
      this.anims.add({ t0: performance.now() + atraso, dur, passo, resolve });
      this.acordar(dur + atraso + 300);
    });
  }

  #encerra(a) { if (this.anims.delete(a)) a.resolve(); }

  /** Termina já tudo o que estiver em andamento. */
  acabarJa() {
    for (const a of [...this.anims]) { a.passo(1); this.#encerra(a); }
    this.sombraVelha = true;
    this.acordar();
  }

  // -------------------------------------------------------------- agulhas

  #descanso(marca) {
    if (this.tabuleiro === 'colcha') {
      return marca === 'X' ? [new Vector3(4.6, -0.02, 1.3), new Vector3(0.22, 0.12, -1)] : [new Vector3(-4.5, -0.02, -0.9), new Vector3(-0.12, 0.12, -1)];
    }
    return marca === 'X'
      ? [new Vector3(3.02, -0.1, 0.62), new Vector3(0.42, 0.3, -1).normalize()]
      : [new Vector3(-3.05, -0.1, 0.5), new Vector3(-0.38, 0.3, -1).normalize()];
  }

  #agulhasLivres() {
    for (const marca of ['X', 'O']) {
      const a = this.agulhas[marca];
      if (a.ocupada) continue;
      if (this.pensando?.marca === marca) {
        const { casa } = this.pensando;
        const c = this.#centro(casa);
        const t = performance.now() / 1000;
        a.mirar(new Vector3(c.x + Math.sin(t * 2.3) * 0.16, 0.62 + Math.sin(t * 3.1) * 0.08, c.z + Math.cos(t * 1.9) * 0.12), new Vector3(-0.42, 0.85, -0.2));
      } else if (this.dona === marca && this.mao) {
        const p = this.#naMesa(this.mao[0], this.mao[1], 0);
        const r = Math.hypot(p.x, p.z);
        if (r < 6.4) a.mirar(new Vector3(p.x, r < RAIO + 0.5 ? 0.42 : 0.7, p.z), SOLTO);
        else a.mirar(...this.#descanso(marca));
      } else a.mirar(...this.#descanso(marca));
    }
    // o pano cede sob a ponta que passeia por cima dele
    const t = pano.uToques.value[2];
    const a = this.dona && this.mao ? this.agulhas[this.dona] : null;
    if (a && !a.ocupada) t.set(a.ponta.x, a.ponta.z, 0.5, -0.05); else t.w = 0;
  }

  /** De quem é a vez, e se essa agulha segue o ponteiro. */
  vez(marca) { this.dona = marca; this.pensando = null; this.acordar(900); }
  ponteiro(x, y) {
    this.mao = x == null ? null : [x, y];
    if (x != null && !this.calmo) this.balancoAlvo.set((x / this.w - 0.5) * 2, (y / this.h - 0.5) * 2);
    this.acordar(500);
  }
  pensar(casa, marca) { this.pensando = casa == null ? null : { casa, marca }; this.acordar(1200); }

  linhaDe(marca, cor) {
    this.cores[marca] = cor;
    this.agulhas[marca].cor(cor);
    this.usando[marca].userData.linha.material.color.set(cor);
    for (const p of this.pecas.values()) if (p.marca === marca && !p.propria) p.malha.material.color.set(cor);
    this.#arrumar();
    this.sombraVelha = true;
    this.acordar();
  }

  // -------------------------------------------------------------- tabuleiros

  montar(tabuleiro) {
    this.acabarJa();
    for (const id of [...this.pecas.keys()]) this.#tirar(id);
    this.tabuleiro = tabuleiro;
    const classico = tabuleiro === 'classico';
    if (!classico && !this.colcha) {
      this.colcha = new Group();
      const fio = (g, cor) => { const m = malhaDeLinha(g, materialDeLinha(cor, { colcha: true, brilho: 0.5 })); m.u.uAv.value = 99; return m; };
      this.colcha.add(colchaDeRetalhos(this.texLinho), fio(geometriaDasGradinhas(), '#4d4a45'), fio(geometriaDasEmendas(), '#f3ead6'));
      this.cena.add(this.colcha);
    }
    this.bastidor.visible = classico;
    if (this.colcha) this.colcha.visible = !classico;
    for (const a of Object.values(this.agulhas)) a.naColcha = !classico;
    pano.uFranze.value = 0;
    pano.uPontos.value.forEach((p) => p.set(0, 0, 0, 0));
    this.ativar(null, true);
    this.riscar(null);
    this.focar(null, true);
    this.redimensionar();
  }

  /** Colcha: que retalhos estão valendo. null = todos. */
  ativar(quais, ja = false) {
    const de = Float32Array.from(ativosDaColcha.uAtivos.value);
    const para = Array.from({ length: 9 }, (_, i) => (!quais || quais.includes(i) ? 1 : 0));
    const passo = (p) => para.forEach((v, i) => { ativosDaColcha.uAtivos.value[i] = de[i] + (v - de[i]) * suave(0, 1, p); });
    if (ja) passo(1); else this.#animar(360, passo);
  }

  /** Aproxima a câmera de um retalho (tela estreita) ou volta a mostrar tudo. */
  focar(r, ja = false) {
    const de = { ...this.foco };
    const c = r == null ? null : centroDoRetalho(r);
    const para = c ? { x: c.x * 0.86, z: c.z * 0.86, zoom: 1.85 } : { x: 0, z: 0, zoom: 1 };
    const passo = (p) => { const t = vaiEVolta(p); for (const k of ['x', 'z', 'zoom']) this.foco[k] = de[k] + (para[k] - de[k]) * t; this.#enquadrar(); this.#porRetrato(); };
    if (ja) { passo(1); return Promise.resolve(); }
    return this.#animar(520, passo).then(() => { this.#porRetrato(); this.#porSol(); this.sombraVelha = true; });
  }

  // -------------------------------------------------------------- bordar

  #peca(id, marca, { x, z }, escala, { geometria, cor, giro = 0, reta = false } = {}) {
    this.#tirar(id);
    const malha = malhaDeLinha(geometria ?? this.geo[marca], materialDeLinha(cor ?? this.cores[marca], { colcha: this.tabuleiro === 'colcha' }));
    malha.u.uOnde.value.set(x, 0, z, escala);
    malha.u.uGiro.value.set(Math.cos(giro), Math.sin(giro));
    this.cena.add(malha);
    const peca = { id, malha, marca, x, z, escala, giro, reta, u: malha.u, propria: !!geometria };
    this.pecas.set(id, peca);
    return peca;
  }

  #tirar(id) {
    const p = this.pecas.get(id);
    if (!p) return;
    this.cena.remove(p.malha);
    p.malha.material.dispose();
    p.malha.customDepthMaterial.dispose();
    if (p.propria) p.malha.geometry.dispose();
    this.pecas.delete(id);
    this.sombraVelha = true;
  }

  // leva um ponto do desenho da casa para o lugar dela no pano
  #noPano(peca, v, livre = false) {
    const c = Math.cos(peca.giro); const s = Math.sin(peca.giro);
    const w = livre ? 1 : peca.escala;
    return new Vector3((v.x * c + v.z * s) * w + (livre ? 0 : peca.x), v.y * w, (v.z * c - v.x * s) * w + (livre ? 0 : peca.z));
  }

  /** Faz a peça chegar ao andamento p, com ou sem agulha. */
  #andar(peca, caminho, p, agulha, de) {
    const k = caminho(p);
    peca.u.uAv.value = k.av;
    peca.u.uFim.value.copy(k.fim);
    if (peca.casa != null) {
      const f = pano.uPontos.value[peca.casa];
      f[peca.marca === 'X' ? 'x' : 'y'] = suave(0.1, 1, p);
    }
    if (!agulha) return;
    const ponta = this.#noPano(peca, k.ponta);
    const dir = this.#noPano(peca, k.dir, true).normalize();
    const junto = de ? suave(0, 0.17, p) : 1;
    if (junto < 1) { ponta.lerpVectors(de.ponta, ponta, junto); dir.lerpVectors(de.dir, dir, junto); }
    agulha.por(ponta, dir);
    const fura = Math.max(0, 1 - Math.abs(ponta.y) / 0.42);
    pano.uToques.value[0].set(ponta.x, ponta.z, 0.32 * peca.escala + 0.06, -0.13 * fura * peca.escala * (p < 1 ? 1 : 0));
    const meio = agulha.ponta.clone().addScaledVector(agulha.dir, 0.5);
    pano.uToques.value[1].set(meio.x, meio.z, 0.3 * peca.escala, p < 1 && ponta.y < 0 ? 0.05 * peca.escala : 0);
  }

  async #bordarPeca(peca, caminho, dur, comAgulha = true) {
    const agulha = comAgulha ? this.agulhas[peca.dono ?? peca.marca] : null;
    const de = agulha && { ponta: agulha.ponta.clone(), dir: agulha.dir.clone() };
    if (agulha) agulha.ocupada = true;
    this.pensando = null;
    this.riscar(null);
    peca.feita = false;
    await this.#animar(dur, (p) => { this.#andar(peca, caminho, p, agulha, de); if (p >= 1) { peca.feita = true; if (agulha) agulha.ocupada = false; } });
  }

  bordar(casa, marca, { dela = false } = {}) {
    const giro = (((casa * 37) % 11) - 5) * 0.012;
    const peca = this.#peca(`c${casa}`, marca, this.#centro(casa), this.#escala, { giro });
    if (this.tabuleiro === 'classico') peca.casa = casa;
    peca.caminho = this.caminho[marca];
    return this.#bordarPeca(peca, peca.caminho, dela ? 860 : 680);
  }

  async desbordar(casa, { rapido = false } = {}) {
    const peca = this.pecas.get(`c${casa}`);
    if (!peca) return;
    const agulha = rapido ? null : this.agulhas[peca.marca];
    if (agulha) agulha.ocupada = true;
    const de = agulha && { ponta: agulha.ponta.clone(), dir: agulha.dir.clone() };
    peca.saindo = true;
    await this.#animar(rapido ? 420 : 460, (p) => {
      this.#andar(peca, peca.caminho, 1 - p * 0.999, agulha, null);
      if (agulha && p < 0.2) { const j = suave(0, 0.2, p); agulha.por(de.ponta.clone().lerp(agulha.ponta, j), de.dir.clone().lerp(agulha.dir, j)); }
      if (p >= 1 && agulha) agulha.ocupada = false;
    });
    if (this.pecas.get(`c${casa}`) === peca) { this.#tirar(`c${casa}`); if (peca.casa != null) pano.uPontos.value[casa].set(0, 0, 0, 0); }
  }

  /** Sem fim: a linha da próxima marca a sair fica bamba. */
  afrouxar(casa) {
    for (const [id, p] of this.pecas) {
      if (id[0] !== 'c' || p.saindo) continue;
      const para = casa != null && id === `c${casa}` ? 1 : 0;
      const de = p.u.uFrouxo.value;
      if (de === para) continue;
      const cor = new Color(this.cores[p.marca]);
      const claro = cor.clone().lerp(new Color('#e2d6bf'), 0.34);
      this.#animar(420, (t) => {
        const v = de + (para - de) * freia(t);
        p.u.uFrouxo.value = v;
        p.malha.material.color.lerpColors(cor, claro, v);
      });
    }
  }

  /** Colcha: um retalho foi ganho; o bordado graúdo toma o lugar dos miúdos. */
  async tomar(r, marca, { dela = false } = {}) {
    const c = centroDoRetalho(r);
    for (let i = 0; i < 9; i++) this.desbordar(r * 9 + i, { rapido: true });
    if (marca === 'V') {
      const { geometria, pontos } = roda(0.98, 12);
      const peca = this.#peca(`g${r}`, 'V', c, 1, { geometria, cor: DOURADO });
      peca.caminho = caminhoDeAlinhavo(emRoda(0.98), pontos);
      return this.#animar(520, (p) => this.#andar(peca, peca.caminho, p, null));
    }
    const peca = this.#peca(`g${r}`, marca, c, GRAUDO);
    peca.casa = r;
    peca.caminho = this.caminho[marca];
    return this.#bordarPeca(peca, peca.caminho, dela ? 900 : 760);
  }

  /** Atravessa a fileira com o fio dourado, puxa e o pano franze. */
  async vencer(linha, marca) {
    const passo = this.tabuleiro === 'colcha' ? RETALHO : PASSO;
    const [a, , b] = linha.map((c) => new Vector3(((c % 3) - 1) * passo, 0, (Math.floor(c / 3) - 1) * passo));
    const d = b.clone().sub(a).normalize();
    const folga = this.tabuleiro === 'colcha' ? 1.05 : 0.86;
    a.addScaledVector(d, -folga); b.addScaledVector(d, folga);
    const { geometria, pontos } = fioDaVitoria([a.x, a.z], [b.x, b.z], this.tabuleiro === 'colcha' ? 1.25 : 1);
    const peca = this.#peca('vitoria', marca, { x: 0, z: 0 }, 1, { geometria, cor: DOURADO });
    peca.dono = marca;
    peca.caminho = caminhoDeAlinhavo((t) => [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, d.x, d.z], pontos);
    await this.#bordarPeca(peca, peca.caminho, 760);
    if (this.pecas.get('vitoria') !== peca) return;
    pano.uFranzeLinha.value.set(a.x, a.z, b.x, b.z);
    await this.#animar(820, (p) => { pano.uFranze.value = 1 - Math.exp(-6 * p) * Math.cos(9 * p) * (1 - p); });
  }

  /** Empate: ela alinhava o pano inteiro em volta. O pano é dela. */
  async deuVelha() {
    if (this.tabuleiro === 'colcha') return;
    const { geometria, pontos } = roda(3.6, 32);
    const peca = this.#peca('roda', 'O', { x: 0, z: 0 }, 1, { geometria, cor: DOURADO });
    peca.dono = 'O';
    peca.caminho = caminhoDeAlinhavo(emRoda(3.6), pontos);
    await this.#bordarPeca(peca, peca.caminho, 1250);
  }

  /** Ela ri e o bastidorzinho sacode. */
  sacudir() {
    const g = this.retrato.grupo;
    this.#animar(1300, (p) => {
      const v = Math.sin(p * 46) * 0.045 * (1 - p);
      g.rotation.set(this.giroDoRetrato + Math.abs(v) * 0.6, v * 0.5, v);
    });
  }

  /** Tira o fio da vitória (ou a roda da Velha) e o pano volta a ficar esticado. */
  async soltarFio() {
    const fr = pano.uFranze.value;
    const extra = ['vitoria', 'roda'].map((id) => this.pecas.get(id)).filter(Boolean);
    if (!extra.length) return;
    await this.#animar(340, (p) => {
      pano.uFranze.value = fr * (1 - suave(0, 0.9, p));
      extra.forEach((x) => { const k = x.caminho(1 - p * 0.999); x.u.uAv.value = k.av; x.u.uFim.value.copy(k.fim); });
    });
    pano.uFranze.value = 0;
    extra.forEach((x) => { if (this.pecas.get(x.id) === x) this.#tirar(x.id); });
  }

  /** Desmancha tudo para uma partida nova. */
  async limpar() {
    this.afrouxar(null);
    this.acabarJa();
    await this.soltarFio();
    const tudo = [...this.pecas.values()];
    await Promise.all(tudo.map((x, i) => this.#animar(380, (p) => { if (x.caminho) this.#andar(x, x.caminho, 1 - p * 0.999, null); else x.u.uAv.value = 12 * (1 - p); }, i * 26)
      .then(() => { if (this.pecas.get(x.id) === x) this.#tirar(x.id); })));
    pano.uPontos.value.forEach((v) => v.set(0, 0, 0, 0));
    pano.uToques.value.forEach((v) => { v.w = 0; });
    this.sombraVelha = true;
    this.acordar();
  }

  /** Mostra uma situação pronta, sem animação. marcas: [[casa, marca]...], grandes: [[retalho, marca]...] */
  por({ marcas = [], grandes = [], frouxa = null, vitoria = null, roda: comRoda = false } = {}) {
    const antes = this.calmo;
    this.acabarJa();
    this.calmo = true;
    for (const id of [...this.pecas.keys()]) this.#tirar(id);
    pano.uPontos.value.forEach((v) => v.set(0, 0, 0, 0));
    pano.uFranze.value = 0;
    marcas.forEach(([c, m]) => this.bordar(c, m));
    grandes.forEach(([r, m]) => this.tomar(r, m));
    if (frouxa != null) this.afrouxar(frouxa);
    if (vitoria) this.vencer(vitoria.linha, vitoria.marca);
    if (comRoda) this.deuVelha();
    this.calmo = antes;
    pano.uToques.value.forEach((v) => { v.w = 0; });
    this.acordar(800);
  }

  // -------------------------------------------------------------- outros

  /** Risco azul da marca na casa em que se está pensando. */
  riscar(casa, marca) {
    const v = risco.uRisco.value;
    if (casa == null) { v.w = 0; this.acordar(80); return; }
    const c = this.#centro(casa);
    risco.uRiscoEscala.value = this.#escala;
    v.set(c.x, c.z, marca === 'X' ? 0 : 1, 0.62);
    this.acordar(200);
  }

  retratar(grafico, ja) { this.retrato.bordar(grafico, ja || this.calmo); this.acordar(400); }

  /** Compila tudo antes de aparecer, para o primeiro ponto não engasgar. */
  async preparar() {
    for (const m of ['X', 'O']) { const p = this.#peca(`p${m}`, m, { x: 40, z: 40 }, 1); p.u.uAv.value = 99; }
    this.acordar();
    await new Promise((r) => { this.aoPintar = r; });
    this.#tirar('pX'); this.#tirar('pO');
  }

  fechar() { this.desistiu = true; this.acabarJa(); this.r.dispose(); }
}
