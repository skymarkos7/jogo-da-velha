// Regras do jogo da velha clássico, 3×3.
// Módulo puro: não conhece tela, som nem armazenamento. Uma partida é um objeto que nunca é
// alterado; cada jogada devolve outra. Isso deixa desfazer, rever e testar triviais.
//
// As casas são numeradas como se lê:   0 1 2
//                                      3 4 5
//                                      6 7 8

export const LINHAS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export const outra = (marca) => (marca === 'X' ? 'O' : 'X');

/** A fileira fechada no tabuleiro, ou null. Devolve { marca, linha }. */
export function fileira(tabuleiro) {
  for (const linha of LINHAS) {
    const [a, b, c] = linha;
    if (tabuleiro[a] && tabuleiro[a] === tabuleiro[b] && tabuleiro[a] === tabuleiro[c]) {
      return { marca: tabuleiro[a], linha };
    }
  }
  return null;
}

/** null enquanto dá para jogar; { tipo: 'vitoria', marca, linha } ou { tipo: 'velha' } no fim. */
export function resultadoDe(tabuleiro) {
  const f = fileira(tabuleiro);
  if (f) return { tipo: 'vitoria', ...f };
  return tabuleiro.every(Boolean) ? { tipo: 'velha' } : null;
}

export function casasLivres(tabuleiro) {
  const livres = [];
  for (let i = 0; i < 9; i++) if (!tabuleiro[i]) livres.push(i);
  return livres;
}

/** Casas em que `marca` fecharia uma fileira agora. */
export function casasQueFecham(tabuleiro, marca) {
  const casas = new Set();
  for (const linha of LINHAS) {
    const vazias = linha.filter((c) => !tabuleiro[c]);
    if (vazias.length === 1 && linha.every((c) => c === vazias[0] || tabuleiro[c] === marca)) {
      casas.add(vazias[0]);
    }
  }
  return [...casas].sort((a, b) => a - b);
}

/** Tabuleiro com mais uma marca (cópia). */
export function com(tabuleiro, casa, marca) {
  const novo = tabuleiro.slice();
  novo[casa] = marca;
  return novo;
}

export function novaPartida(comeca = 'X') {
  return { comeca, vez: comeca, tabuleiro: Array(9).fill(null), lances: [], resultado: null };
}

export function podeJogar(partida, casa) {
  return !partida.resultado && Number.isInteger(casa) && casa >= 0 && casa < 9 && !partida.tabuleiro[casa];
}

/** Joga na casa. Jogada proibida devolve a mesma partida, sem mexer em nada. */
export function jogar(partida, casa) {
  if (!podeJogar(partida, casa)) return partida;
  const marca = partida.vez;
  const tabuleiro = com(partida.tabuleiro, casa, marca);
  return {
    ...partida,
    tabuleiro,
    vez: outra(marca),
    lances: [...partida.lances, { casa, marca }],
    resultado: resultadoDe(tabuleiro),
  };
}

/** Volta `quantos` lances, refazendo a partida do começo. */
export function desfazer(partida, quantos = 1) {
  const lances = partida.lances.slice(0, Math.max(0, partida.lances.length - quantos));
  return lances.reduce((p, l) => jogar(p, l.casa), novaPartida(partida.comeca));
}
