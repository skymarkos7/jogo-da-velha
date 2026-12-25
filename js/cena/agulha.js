// A agulha, a linha solta que pende dela (corda de verdade, por Verlet) e o caminho que a agulha
// faz para bordar cada marca.

import { CatmullRomCurve3, Group, LatheGeometry, Mesh, Quaternion, TorusGeometry, Vector2, Vector3 } from '../../vendor/three.js';
import { ALTURA, ARGOLA, BRACO, RAIO, limita } from './base.js';
import { aco, latao } from './bastidor.js';
import { ELOS, malhaDeLinha, materialDeLinha, tecer } from './linha.js';

export const COMPRIMENTO = 1.72;
const CIMA = new Vector3(0, 1, 0);

export class Agulha {
  constructor(grupo, cor) {
    this.peca = new Group();
    const L = COMPRIMENTO;
    const corpo = new Mesh(new LatheGeometry([[0, 0], [0.014, 0.05], [0.027, 0.2], [0.036, 0.42], [0.038, L * 0.72], [0.043, L * 0.86], [0.03, L * 0.9]].map(([x, y]) => new Vector2(x, y)), 12), aco());
    const fundo = new Mesh(new TorusGeometry(0.058, 0.02, 8, 20), latao());
    fundo.scale.set(0.62, 1.75, 1);
    fundo.position.y = L * 0.93;
    corpo.castShadow = fundo.castShadow = true;
    this.peca.add(corpo, fundo);
    grupo.add(this.peca);

    this.ponta = new Vector3(3, 1, 1);
    this.dir = new Vector3(0.4, 0.8, 0.4).normalize(); // da ponta para o fundo
    this.alvoPonta = this.ponta.clone();
    this.alvoDir = this.dir.clone();
    this.giro = new Quaternion();

    // linha solta
    this.nos = Array.from({ length: 19 }, (_, i) => new Vector3(3 + i * 0.05, 1.5, 1 + i * 0.12));
    this.antes = this.nos.map((n) => n.clone());
    this.passoDaLinha = 0.17;
    this.sobra = 0;
    this.mat = materialDeLinha(cor, { livre: true });
    this.molde = Array.from({ length: 55 }, () => [0, 0, 0]);
    this.linha = malhaDeLinha(this.#tubo(), this.mat);
    grupo.add(this.linha);
    this.chao = (x, z) => {
      if (this.naColcha) return Math.max(Math.abs(x), Math.abs(z)) < 4.2 ? 0.23 : -0.06;
      const r = Math.hypot(x, z);
      if (r < RAIO) return 0.07;
      if (r < RAIO + 0.34) return 0.26;
      return Math.max(-ALTURA + 0.12, 0.2 - (r - RAIO - 0.34) * 0.5);
    };
  }

  #tubo() {
    return tecer([{ pts: this.molde, ponto: 0, base: [0, 0, 0], ponta: [0, 0, 0], raio: 0.05 }], 6);
  }

  cor(c) { this.mat.color.set(c); }

  get fundo() { return this.ponta.clone().addScaledVector(this.dir, COMPRIMENTO * 0.95); }

  /** Vai suavemente para uma pose. */
  mirar(ponta, dir) { this.alvoPonta.copy(ponta); this.alvoDir.copy(dir).normalize(); }

  /** Fica exatamente numa pose, agora. */
  por(ponta, dir) {
    this.ponta.copy(ponta); this.dir.copy(dir).normalize();
    this.alvoPonta.copy(this.ponta); this.alvoDir.copy(this.dir);
  }

  /** Devolve true enquanto ainda se mexe. */
  passo(dt) {
    const k = 1 - Math.exp(-dt * 13);
    this.ponta.lerp(this.alvoPonta, k);
    this.dir.lerp(this.alvoDir, k).normalize();
    this.giro.setFromUnitVectors(CIMA, this.dir);
    this.peca.position.copy(this.ponta);
    this.peca.quaternion.copy(this.giro);

    this.sobra = Math.min(this.sobra + dt, 0.1);
    while (this.sobra > 1 / 90) { this.sobra -= 1 / 90; this.#fisica(1 / 90); }
    let mexe = this.ponta.distanceTo(this.alvoPonta);
    this.nos.forEach((n, i) => { mexe = Math.max(mexe, n.distanceTo(this.antes[i]) * 14); });

    const curva = new CatmullRomCurve3(this.nos, false, 'centripetal');
    const v = new Vector3();
    const n = this.molde.length;
    for (let i = 0; i < n; i++) { curva.getPoint(i / (n - 1), v); this.molde[i][0] = v.x; this.molde[i][1] = v.y; this.molde[i][2] = v.z; }
    const novo = this.#tubo();
    const g = this.linha.geometry;
    for (const nome of ['position', 'normal', 'aTg', 'aFio']) { g.attributes[nome].array.set(novo.attributes[nome].array); g.attributes[nome].needsUpdate = true; }
    novo.dispose();
    return mexe > 0.012;
  }

  #fisica(h) {
    const topo = this.fundo;
    const v = new Vector3();
    this.nos.forEach((n, i) => {
      v.subVectors(n, this.antes[i]).multiplyScalar(0.94);
      this.antes[i].copy(n);
      n.add(v);
      n.y -= 15 * h * h;
    });
    for (let k = 0; k < 10; k++) {
      this.nos[0].copy(topo);
      for (let i = 1; i < this.nos.length; i++) {
        const a = this.nos[i - 1]; const b = this.nos[i];
        v.subVectors(b, a);
        const d = v.length() || 1e-4;
        const falta = (d - this.passoDaLinha) / d;
        if (i === 1) b.addScaledVector(v, -falta);
        else { a.addScaledVector(v, falta * 0.5); b.addScaledVector(v, -falta * 0.5); }
        // linha não dobra em quina
        if (i > 1) {
          const c = this.nos[i - 2];
          v.subVectors(b, c);
          const e = v.length() || 1e-4;
          if (e < this.passoDaLinha * 1.55) { v.multiplyScalar((this.passoDaLinha * 1.55 - e) / e * 0.22); b.add(v); if (i > 2) c.sub(v); }
        }
      }
      for (let i = 1; i < this.nos.length; i++) {
        const n = this.nos[i];
        const y = this.chao(n.x, n.z);
        if (n.y < y) { n.y = y; this.antes[i].lerp(n, 0.35); }
      }
    }
  }

  assentar(vezes = 160) { for (let i = 0; i < vezes; i++) this.#fisica(1 / 90); }

  mostrar(sim) { this.peca.visible = this.linha.visible = sim; }
}

// ---------------------------------------------------------------- caminhos de bordar
// Cada caminho diz, para um andamento de 0 a 1: onde está a agulha, quantos pontos já saíram e onde
// está o fundo dela (é de lá que a linha vem). Medidas no tamanho da casa, com centro em 0.

const SAIDA = new Vector3(0.5, 0.8, 0.45).normalize();

export function caminhoDoX() {
  const b = BRACO;
  const nos = [
    [0.15, 0.75, 1.0], [-0.15, 0, 0.86], [-0.42, -0.12, 0.74], [-b, 0, b, 'A'],
    [-0.35, 0.5, 0.3], [0, 0.78, -0.05], [0.42, 0.46, -0.48], [b, 0, -b, 'B'],
    [0.66, -0.14, 0], [b, 0, b, 'C'],
    [0.35, 0.52, 0.3], [0, 0.82, -0.05], [-0.42, 0.48, -0.48], [-b, 0, -b, 'D'],
    [-0.52, -0.12, -0.32], [-0.36, 0, -0.05], [-0.1, 0.6, 0.5], [0.25, 1.0, 1.2], [0.5, 1.15, 1.9], [0.7, 1.2, 2.6],
  ];
  const curva = new CatmullRomCurve3(nos.map((n) => new Vector3(n[0], n[1], n[2])), false, 'centripetal');
  curva.arcLengthDivisions = 400;
  const total = curva.getLength();
  const comps = curva.getLengths();
  const marco = {};
  nos.forEach((n, i) => { if (n[3]) marco[n[3]] = comps[Math.round((i / (nos.length - 1)) * 400)]; });
  const em = (s) => (s <= 0 ? curva.getPoint(0).addScaledVector(SAIDA, -s) : curva.getPointAt(Math.min(1, s / total)));
  return (p) => {
    const s = total * p;
    const e = s - COMPRIMENTO;
    const ponta = em(s);
    const fundo = em(e);
    let av = 0;
    if (e > marco.A) av = Math.min(1, (e - marco.A) / (marco.B - marco.A));
    if (e > marco.C) av = 1 + Math.min(1, (e - marco.C) / (marco.D - marco.C));
    if (e > marco.D) av = 2 + (e - marco.D) * 1.2;
    if (p >= 1) av = 99;
    return { ponta, dir: fundo.clone().sub(ponta), av, fim: fundo };
  };
}

export function caminhoDoO() {
  const passo = (Math.PI * 2) / ELOS;
  return (p) => {
    const v = p * (ELOS + 1);
    const f = v < ELOS ? v % 1 : 1;
    const a = -Math.PI / 2 + Math.min(v + 0.2, ELOS + 0.4) * passo;
    const y = v < ELOS ? -0.1 + 0.52 * Math.sin(Math.PI * f) : (v - ELOS) * 1.3 - 0.1;
    const ponta = new Vector3(Math.cos(a) * ARGOLA, y, Math.sin(a) * ARGOLA);
    const dir = new Vector3(Math.cos(a) * 0.4 + 0.12, 0.95, Math.sin(a) * 0.4 + 0.1).normalize();
    return { ponta, dir, av: p >= 1 ? 99 : v, fim: ponta.clone().addScaledVector(dir, 0.5) };
  };
}

/** Alinhavo reto (vitória) ou em roda (velha): a agulha sobe e desce acompanhando a linha. */
export function caminhoDeAlinhavo(onde, pontos) {
  return (p) => {
    const v = p * (pontos + 1.2);
    const t = limita((v + 0.3) / pontos);
    const [x, z, dx, dz] = onde(t);
    const y = v < pontos ? 0.04 + 0.34 * Math.sin(Math.PI * (v % 1)) : (v - pontos) * 1.1;
    const ponta = new Vector3(x, y, z);
    const dir = new Vector3(-dx * 0.75 + 0.15, 0.7, -dz * 0.75 + 0.1).normalize();
    return { ponta, dir, av: p >= 1 ? 99 : v, fim: ponta.clone().addScaledVector(dir, 0.4) };
  };
}

