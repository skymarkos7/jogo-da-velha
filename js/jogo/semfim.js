// Sem fim: cada um só tem três pontos no pano. Ao bordar o quarto, o mais antigo se solta.
// A casa que vai vagar ainda conta como ocupada na hora da jogada. Nunca enche, nunca dá velha.

import { LINHAS, fileira, outra } from './classico.js';

export const PONTOS = 3;

export function novaPartida(comeca = 'X') {
  return { comeca, vez: comeca, tabuleiro: Array(9).fill(null), filas: { X: [], O: [] }, lances: [], resultado: null, soltou: null };
}

export function podeJogar(p, casa) {
  return !p.resultado && Number.isInteger(casa) && casa >= 0 && casa < 9 && !p.tabuleiro[casa];
}

/** Casa que se solta se quem está na vez jogar agora (ou null). */
export const vaiSoltar = (p, marca = p.vez) => (p.filas[marca].length === PONTOS ? p.filas[marca][0] : null);

function mover(p, casa, marca) {
  const tabuleiro = p.tabuleiro.slice();
  const fila = p.filas[marca].slice();
  const soltou = fila.length === PONTOS ? fila.shift() : null;
  if (soltou != null) tabuleiro[soltou] = null;
  tabuleiro[casa] = marca;
  fila.push(casa);
  return { tabuleiro, filas: { ...p.filas, [marca]: fila }, soltou };
}

export function jogar(p, casa) {
  if (!podeJogar(p, casa)) return p;
  const m = mover(p, casa, p.vez);
  const f = fileira(m.tabuleiro);
  return { ...p, ...m, vez: outra(p.vez), lances: [...p.lances, { casa, marca: p.vez }], resultado: f ? { tipo: 'vitoria', ...f } : null };
}

export function desfazer(p, quantos = 1) {
  return p.lances.slice(0, Math.max(0, p.lances.length - quantos)).reduce((q, l) => jogar(q, l.casa), novaPartida(p.comeca));
}

const livres = (p) => p.tabuleiro.flatMap((m, i) => (m ? [] : [i]));

/** Casas que dariam a vitória a `marca` se fosse a vez dela. */
export const queFecham = (p, marca) => livres(p).filter((c) => fileira(mover(p, c, marca).tabuleiro)?.marca === marca);

// ---------------------------------------------------------------- a cabeça da Velha
// Com os três pontos de cada lado no pano só existem 60.480 situações. Resolve-se tudo de trás para
// a frente, uma vez, em poucos milissegundos: valor > 0 vence em n lances, < 0 perde em n, 0 se arrasta.

const FAZ_FILA = new Uint8Array(512);
for (let b = 0; b < 512; b++) FAZ_FILA[b] = LINHAS.some((l) => l.every((c) => b & (1 << c))) ? 1 : 0;
const chave = (m, t) => ((((m[0] * 9 + m[1]) * 9 + m[2]) * 9 + t[0]) * 9 + t[1]) * 9 + t[2];
let tabela = null;

export function resolverTudo() {
  if (tabela) return tabela;
  const valor = new Int8Array(9 ** 6);
  const situacoes = [];
  const trio = [];
  for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) for (let c = 0; c < 9; c++) if (a !== b && b !== c && a !== c) trio.push([a, b, c]);
  for (const m of trio) {
    for (const t of trio) {
      if (t.some((c) => m.includes(c))) continue;
      const k = chave(m, t);
      const segue = [];
      for (let c = 0; c < 9; c++) {
        if (m.includes(c) || t.includes(c)) continue;
        if (FAZ_FILA[(1 << m[1]) | (1 << m[2]) | (1 << c)]) valor[k] = 1;
        else segue.push(chave(t, [m[1], m[2], c]));
      }
      if (!valor[k]) situacoes.push([k, segue]);
    }
  }
  for (let n = 2, mudou = true; mudou || n < 4; n++) {
    mudou = false;
    const novos = [];
    for (const [k, segue] of situacoes) {
      if (valor[k]) continue;
      if (segue.some((s) => valor[s] === -(n - 1))) novos.push([k, n]);
      else if (segue.every((s) => valor[s] > 0)) novos.push([k, -n]);
    }
    for (const [k, v] of novos) { valor[k] = v; mudou = true; }
  }
  tabela = valor;
  return valor;
}

const memoria = new Map();

/** Valor da situação para quem está na vez: > 0 vence em n lances, < 0 perde em n, 0 ninguém força. */
export function valorDe(p) {
  if (p.resultado) return -1;
  const eu = p.filas[p.vez]; const ele = p.filas[outra(p.vez)];
  if (eu.length === 3 && ele.length === 3) return resolverTudo()[chave(eu, ele)];
  const id = `${eu}|${ele}`;
  if (!memoria.has(id)) {
    let melhor = null;
    for (const c of livres(p)) {
      const v = valorDaJogada(p, c);
      if (melhor === null || nota(v) > nota(melhor)) melhor = v;
    }
    memoria.set(id, melhor);
  }
  return memoria.get(id);
}

/** Vencer logo é melhor que tarde; perder tarde é melhor que logo. */
const nota = (v) => (v > 0 ? 1000 - v : v < 0 ? -1000 - v : 0);

export function valorDaJogada(p, casa) {
  const q = jogar(p, casa);
  if (q.resultado) return 1;
  const v = valorDe(q);
  return v > 0 ? -(v + 1) : v < 0 ? -v + 1 : 0;
}

const umDe = (lista, sorteio) => lista[Math.min(lista.length - 1, Math.floor(sorteio() * lista.length))];

export function pensar(p, humor = 'atenta', sorteio = Math.random) {
  const todas = livres(p);
  if (humor === 'oculos') {
    const notas = todas.map((c) => nota(valorDaJogada(p, c)));
    const topo = Math.max(...notas);
    return umDe(todas.filter((_, i) => notas[i] === topo), sorteio);
  }
  const fecha = queFecham(p, p.vez);
  if (fecha.length && (humor === 'atenta' || sorteio() < 0.5)) return umDe(fecha, sorteio);
  if (humor === 'atenta' || sorteio() < 0.35) {
    // não entregar a vitória na jogada seguinte
    const seguras = todas.filter((c) => { const q = jogar(p, c); return !queFecham(q, q.vez).length; });
    if (seguras.length) return seguras.includes(4) && sorteio() < 0.5 ? 4 : umDe(seguras, sorteio);
  }
  return umDe(todas, sorteio);
}

/** O que a jogada teve de interessante (mesmo formato de `reparar` do clássico). */
export function reparar(p, casa) {
  const eu = p.vez; const outro = outra(eu);
  const q = jogar(p, casa);
  const agora = q.resultado ? [] : queFecham(q, eu);
  const ameacava = queFecham(p, outro);
  const fim = !!q.resultado;
  return {
    lance: q.lances.length,
    lugar: casa === 4 ? 'meio' : casa % 2 === 0 ? 'canto' : 'lado',
    fim: q.resultado?.tipo ?? null,
    tapou: ameacava.includes(casa),
    passouBatido: !fim && queFecham(p, eu).length > 0,
    deixouAberta: !fim && queFecham(q, outro).length > 0,
    armou: !fim && agora.length === 1,
    armouDupla: !fim && agora.length >= 2,
    soltou: q.soltou != null,
  };
}
