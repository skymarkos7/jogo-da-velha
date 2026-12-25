// Colcha: nove jogos da velha costurados num só.
// A casa em que você borda manda o outro para o retalho de mesma posição. Se esse retalho já foi
// decidido, ele escolhe onde quiser. Ganha quem tomar três retalhos em fila.
// Casas de 0 a 80: retalho × 9 + casa dentro dele.

import { LINHAS, fileira, outra } from './classico.js';

export function novaPartida(comeca = 'X') {
  return { comeca, vez: comeca, casas: Array(81).fill(null), retalhos: Array(9).fill(null), ativo: null, lances: [], resultado: null, tomou: null };
}

export function podeJogar(p, n) {
  if (p.resultado || !Number.isInteger(n) || n < 0 || n > 80 || p.casas[n]) return false;
  const r = Math.floor(n / 9);
  return !p.retalhos[r] && (p.ativo === null || p.ativo === r);
}

export const jogaveis = (p) => { const l = []; for (let n = 0; n < 81; n++) if (podeJogar(p, n)) l.push(n); return l; };

/** Retalhos em que se pode bordar agora. */
export const abertos = (p) => (p.resultado ? [] : p.ativo !== null ? [p.ativo] : p.retalhos.flatMap((d, r) => (d ? [] : [r])));

export function jogar(p, n) {
  if (!podeJogar(p, n)) return p;
  const marca = p.vez;
  const casas = p.casas.slice();
  casas[n] = marca;
  const r = Math.floor(n / 9);
  const dentro = casas.slice(r * 9, r * 9 + 9);
  const retalhos = p.retalhos.slice();
  if (fileira(dentro)) retalhos[r] = marca;
  else if (dentro.every(Boolean)) retalhos[r] = 'V'; // deu velha neste retalho: não é de ninguém
  const linha = retalhos[r] === marca ? LINHAS.find((l) => l.every((x) => retalhos[x] === marca)) : null;
  const resultado = linha ? { tipo: 'vitoria', marca, linha } : retalhos.every(Boolean) ? { tipo: 'velha' } : null;
  const destino = n % 9;
  return {
    ...p, casas, retalhos, resultado, vez: outra(marca), lances: [...p.lances, { casa: n, marca }],
    ativo: retalhos[destino] ? null : destino, tomou: retalhos[r] ? { retalho: r, por: retalhos[r] } : null,
  };
}

export function desfazer(p, quantos = 1) {
  return p.lances.slice(0, Math.max(0, p.lances.length - quantos)).reduce((q, l) => jogar(q, l.casa), novaPartida(p.comeca));
}

// ---------------------------------------------------------------- a cabeça da Velha
// Busca alfa-beta com aprofundamento e relógio. O valor de um retalho aberto é a chance estimada de
// cada lado tomá-lo; o da colcha, a chance de completar uma fileira de retalhos.

const POT3 = [1, 3, 9, 27, 81, 243, 729, 2187, 6561];
const DONO = new Int8Array(19683);      // 0 aberto, 1 X, 2 O, 3 velha
const CHANCE = [new Float32Array(19683), new Float32Array(19683), new Float32Array(19683)]; // [_, X, O]
for (let e = 0; e < 19683; e++) {
  const c = POT3.map((q) => Math.floor(e / q) % 3);
  for (const l of LINHAS) if (c[l[0]] && c[l[0]] === c[l[1]] && c[l[0]] === c[l[2]]) DONO[e] = c[l[0]];
  if (!DONO[e] && c.every(Boolean)) DONO[e] = 3;
  for (const m of [1, 2]) {
    if (DONO[e]) { CHANCE[m][e] = DONO[e] === m ? 1 : 0; continue; }
    let s = 0;
    for (const l of LINHAS) {
      const meus = l.filter((i) => c[i] === m).length;
      if (l.every((i) => c[i] !== 3 - m)) s += meus === 2 ? 0.3 : meus === 1 ? 0.075 : 0.022;
    }
    CHANCE[m][e] = Math.min(0.86, s + 0.02);
  }
}
const PESO = [1.1, 1, 1.1, 1, 1.35, 1, 1.1, 1, 1.1];

class Busca {
  constructor(p, ate) {
    this.e = new Int32Array(9);
    this.d = new Uint8Array(9);
    p.casas.forEach((m, n) => { if (m) this.e[Math.floor(n / 9)] += (m === 'X' ? 1 : 2) * POT3[n % 9]; });
    for (let r = 0; r < 9; r++) this.d[r] = DONO[this.e[r]];
    this.ate = ate;
    this.nos = 0;
  }

  nota(m) {
    const o = 3 - m;
    const { e, d } = this;
    let s = 0;
    for (const [a, b, c] of LINHAS) {
      s += (CHANCE[m][e[a]] * CHANCE[m][e[b]] * CHANCE[m][e[c]] - CHANCE[o][e[a]] * CHANCE[o][e[b]] * CHANCE[o][e[c]]) * 100;
    }
    for (let r = 0; r < 9; r++) if (d[r] !== 3) s += (CHANCE[m][e[r]] - CHANCE[o][e[r]]) * 7 * PESO[r];
    return s;
  }

  venceu(m) { const { d } = this; return LINHAS.some(([a, b, c]) => d[a] === m && d[b] === m && d[c] === m); }

  lances(ativo) {
    const l = [];
    for (let r = 0; r < 9; r++) {
      if (this.d[r] || (ativo >= 0 && r !== ativo)) continue;
      for (let i = 0; i < 9; i++) if (Math.floor(this.e[r] / POT3[i]) % 3 === 0) l.push(r * 9 + i);
    }
    return l;
  }

  // ordem barata: quem fecha retalho e quem não solta o outro vêm primeiro
  ordena(l, m) {
    const v = new Map(l.map((n) => {
      const r = (n / 9) | 0; const i = n % 9;
      return [n, (DONO[this.e[r] + m * POT3[i]] === m ? 5 : 0) + (this.d[i] ? -3 : -2 * CHANCE[3 - m][this.e[i]]) + (i === 4 ? 0.1 : 0)];
    }));
    return l.sort((a, b) => v.get(b) - v.get(a));
  }

  descer(ativo, m, fundo, a, b) {
    if ((++this.nos & 1023) === 0 && this.agora() > this.ate) throw this;
    const l = this.lances(ativo);
    if (!l.length) return 0;
    if (!fundo) return this.nota(m);
    if (fundo > 1) this.ordena(l, m);
    let melhor = -1e9;
    for (const n of l) {
      const v = this.tentar(n, m, fundo, a, b);
      if (v > melhor) melhor = v;
      if (v > a) a = v;
      if (a >= b) break;
    }
    return melhor;
  }

  tentar(n, m, fundo, a, b) {
    const r = (n / 9) | 0; const i = n % 9;
    this.e[r] += m * POT3[i];
    const antes = this.d[r];
    this.d[r] = DONO[this.e[r]];
    let v;
    try {
      v = this.d[r] === m && this.venceu(m) ? 5000 + fundo : -this.descer(this.d[i] ? -1 : i, 3 - m, fundo - 1, -b, -a);
    } finally {
      this.e[r] -= m * POT3[i];
      this.d[r] = antes;
    }
    return v;
  }
}

/** A casa em que ela borda. `tempo` em ms é o fôlego dela de óculos. */
export function pensar(p, humor = 'atenta', { tempo = 420, sorteio = Math.random, relogio = () => performance.now() } = {}) {
  const todas = jogaveis(p);
  if (!todas.length) return -1;
  if (humor === 'cochilando' && sorteio() < 0.45) return todas[Math.floor(sorteio() * todas.length)];
  const m = p.vez === 'X' ? 1 : 2;
  const inicio = relogio();
  const busca = new Busca(p, humor === 'oculos' ? inicio + tempo : Infinity);
  busca.agora = relogio;
  const maximo = humor === 'oculos' ? 14 : humor === 'atenta' ? 2 : 1;
  let ordem = todas.map((n) => [n, sorteio()]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  busca.ordena(ordem, m);
  let escolhida = ordem[0];
  try {
    for (let fundo = 1; fundo <= maximo; fundo++) {
      let a = -1e9;
      const notas = [];
      for (const n of ordem) {
        const v = busca.tentar(n, m, fundo, -1e9, -a);
        notas.push([n, v]);
        if (v > a) a = v;
      }
      notas.sort((x, y) => y[1] - x[1]);
      ordem = notas.map((x) => x[0]);
      [escolhida] = ordem;
      if (Math.abs(notas[0][1]) > 4000) break;
    }
  } catch (e) { if (e !== busca) throw e; }
  return escolhida;
}
