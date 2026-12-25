// O retrato da Velha, ponto por ponto.
// A base é um gráfico de ponto-cruz de verdade (grafico.js): cada letra é uma cor de linha.
// Expressão nenhuma é imagem pronta: olhos, sobrancelhas, boca e óculos são pontos bordados por
// cima da base, e mudar de cara é desmanchar uns pontos e bordar outros.

import { BASE, CORES } from './grafico.js';

export { CORES };
export const LADO = BASE.length;
export const VAZIO = '.';

const MEIO = LADO / 2; // coluna à direita do eixo do rosto

/** Cada cara é uma receita. Campos ausentes usam os de `serena`. */
export const CARAS = {
  serena: { olhos: 'abertos', sobrancelhas: ['calma', 'calma'], boca: 'sorrisinho' },
  sorrindo: { olhos: 'abertos', sobrancelhas: ['erguida', 'erguida'], boca: 'sorriso', corada: true },
  orgulhosa: { olhos: 'rindo', sobrancelhas: ['erguida', 'erguida'], boca: 'sorriso', corada: true },
  gargalhada: { olhos: 'rindo', sobrancelhas: ['alta', 'alta'], boca: 'gargalhada', corada: true },
  gargalhada2: { olhos: 'apertados', sobrancelhas: ['erguida', 'erguida'], boca: 'gargalhadona', corada: true },
  desconfiada: { olhos: ['meio', 'abertos'], sobrancelhas: ['franzida', 'alta'], boca: 'torta' },
  pensando: { olhos: 'abertos', sobrancelhas: ['franzida', 'calma'], boca: 'reta', sinal: 'reticencias' },
  surpresa: { olhos: 'arregalados', sobrancelhas: ['alta', 'alta'], boca: 'oh', sinal: 'exclamacao' },
  contrariada: { olhos: 'meio', sobrancelhas: ['aflita', 'aflita'], boca: 'bico' },
  cochilando: { olhos: 'fechados', sobrancelhas: ['calma', 'calma'], boca: 'sono', sinal: 'z' },
  cochilando2: { olhos: 'fechados', sobrancelhas: ['calma', 'calma'], boca: 'sono2', sinal: 'zz' },
  espiando: { olhos: ['fechados', 'meio'], sobrancelhas: ['calma', 'erguida'], boca: 'sono' },
};

// Olhos: seis pontos de largura, do canto de fora para o de dentro. `*` é o branco do olho, onde
// a menina do olho se move. A primeira linha fica na fileira indicada.
const OLHOS = {
  abertos: { y: 22, d: [' cccc ', 'nnnnnn', 'n*****', ' *****', ' **** ', ' cccc '] },
  meio: { y: 23, d: ['  cccc', 'cccccc', 'nnnnnn', ' *****', ' cccc '] },
  arregalados: { y: 22, d: [' nnnn ', 'n****n', '******', '******', ' **** ', ' cccc '] },
  fechados: { y: 24, d: [' cccc ', 'cccccc', 'ncccc ', ' nnnnn', '  cc  '] },
  rindo: { y: 23, d: [' cccc ', '  nnnn', ' nnccn', 'nn    ', '  ccc '] },
  apertados: { y: 24, d: ['  ccc ', 'nn  nn', ' nnnn ', '  ccc '] },
};

// Sobrancelhas: altura de cada um dos seis pontos, do lado do nariz para fora.
const SOBRANCELHAS = {
  calma: [1, 0, 0, 0, 0, 1],
  erguida: [0, -1, -1, -1, 0, 1],
  alta: [-1, -2, -2, -2, -1, 0],
  franzida: [2, 1, 1, 0, 0, 1],
  aflita: [-2, -1, -1, 0, 1, 1],
};

const BOCAS = {
  sorrisinho: { y: 34, d: ['d          d', ' LL      LL ', '  LLLLLLLL  ', '   vvvvvv   '] },
  sorriso: { y: 33, d: ['d            d', ' L          L ', ' LLL      LLL ', '  lLLLLLLLLl  ', '   vvvvvvvv   ', '     cccc     '] },
  gargalhada: { y: 33, d: ['d            d', ' LLLLLLLLLLLL ', ' LttttttttttL ', '  LkkkkkkkkL  ', '   LkvvvvkL   ', '    LLLLLL    '] },
  gargalhadona: { y: 32, d: ['d            d', ' LLLLLLLLLLLL ', ' LttttttttttL ', ' LkkkkkkkkkkL ', '  LkkkkkkkkL  ', '  LkkvvvvkkL  ', '   LkvvvvkL   ', '    LLLLLL    '] },
  torta: { y: 34, d: ['          LL', '  LLLLLLLL  ', '  vvvvvv    ', '    cc      '] },
  reta: { y: 35, d: [' LLLLLLLL ', '  vvvvvv  '] },
  bico: { y: 35, d: ['   LLLLLL   ', ' LLvvvvvvLL ', 'd          d'] },
  oh: { y: 34, d: ['  LLLL  ', ' LkkkkL ', ' LkkkkL ', ' LkkkkL ', '  vvvv  '] },
  sono: { y: 35, d: ['LLLLLLLL', ' vvvvvv '] },
  sono2: { y: 35, d: [' LLLLLL ', '  LkkL  ', '  vvvv  '] },
};

// Sinais bordados no pano, ao lado da cabeça.
const SINAIS = {
  z: [[45, 17, ['SSSS', '  S ', ' S  ', 'SSSS']]],
  zz: [[45, 17, ['SSSS', '  S ', ' S  ', 'SSSS']], [46, 10, ['SSSSS', '   S ', '  S  ', ' S   ', 'SSSSS']]],
  reticencias: [[44, 15, ['SS  SS  SS', 'SS  SS  SS']]],
  exclamacao: [[46, 9, ['SSS', 'SSS', 'SSS', 'SSS', ' S ', '   ', 'SSS', 'SSS']]],
};

const OCULOS = [
  '  OOOOOO  ',
  ' O      O ',
  'O        O',
  'O        O',
  'O        O',
  'O        O',
  ' O      O ',
  '  OOOOOO  ',
];

/**
 * Monta o gráfico de uma cara. `olhar` vai de -1 (esquerda/baixo) a 1 (direita/cima).
 * Devolve um vetor de LADO × LADO letras, linha por linha.
 */
export function compor(cara = 'serena', { olhar = [0, 0], oculos = false, piscando = false } = {}) {
  const receita = { ...CARAS.serena, sinal: null, corada: false, ...CARAS[cara] };
  const pano = BASE.join('').split('');
  const poe = (x, y, c) => { if (x >= 0 && x < LADO && y >= 0 && y < LADO) pano[y * LADO + x] = c; };
  // lado -1 é o olho à esquerda de quem vê; d conta do eixo do rosto para fora
  const coluna = (lado, d) => (lado < 0 ? MEIO - 1 - d : MEIO + d);

  if (receita.corada) {
    for (const lado of [-1, 1]) {
      for (let d = 7; d < 11; d++) for (let y = 30; y < 33; y++) if (!(d > 9 && y !== 31)) poe(coluna(lado, d), y, 'r');
    }
  }

  [-1, 1].forEach((lado, i) => {
    let nome = Array.isArray(receita.olhos) ? receita.olhos[i] : receita.olhos;
    if (piscando && nome !== 'rindo' && nome !== 'apertados') nome = 'fechados';
    const olho = OLHOS[nome];
    const brancos = [];
    olho.d.forEach((linha, j) => {
      [...linha].forEach((c, k) => {
        if (c === ' ') return;
        const x = coluna(lado, 8 - k);
        const y = olho.y + j;
        if (c === '*') { brancos.push([x, y]); poe(x, y, 'w'); } else poe(x, y, c);
      });
    });
    if (brancos.length) {
      const xs = brancos.map((b) => b[0]);
      const ys = brancos.map((b) => b[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const px = Math.round((x0 + x1 - 2) / 2 + olhar[0] * 1.6);
      const py = nome === 'arregalados' ? y0 + 1 : y0;
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < 3; k++) {
          const [x, y] = [px + k, py + j];
          if (x < x0 || x > x1 || y > y1 || !brancos.some((b) => b[0] === x && b[1] === y)) continue;
          poe(x, y, j === 0 && k === 0 ? 'W' : j + k > 2 ? 'i' : 'k');
        }
      }
    }
    SOBRANCELHAS[receita.sobrancelhas[i]].forEach((dy, k) => {
      const x = coluna(lado, 3 + k);
      const y = 20 + dy;
      poe(x, y, k === 5 ? 'h' : 'H');
      if (k < 5) poe(x, y + 1, 'g');
    });
  });

  const boca = BOCAS[receita.boca];
  boca.d.forEach((linha, j) => {
    [...linha].forEach((c, k) => { if (c !== ' ') poe(MEIO - linha.length / 2 + k, boca.y + j, c); });
  });

  if (oculos) {
    for (const lado of [-1, 1]) {
      OCULOS.forEach((linha, j) => [...linha].forEach((c, k) => { if (c !== ' ') poe(coluna(lado, 1 + k), 22 + j, c); }));
      poe(coluna(lado, 11), 24, 'O');
      poe(coluna(lado, 0), 24, 'O');
      poe(coluna(lado, 7), 23, 'q');
      poe(coluna(lado, 8), 24, 'q');
    }
  }

  for (const [x, y, d] of SINAIS[receita.sinal] ?? []) {
    d.forEach((linha, j) => [...linha].forEach((c, k) => { if (c !== ' ') poe(x + k, y + j, c); }));
  }
  return pano;
}

/** Índices dos pontos que mudam de uma cara para outra. */
export function diferencas(de, para) {
  const mudam = [];
  for (let i = 0; i < para.length; i++) if (de[i] !== para[i]) mudam.push(i);
  return mudam;
}
