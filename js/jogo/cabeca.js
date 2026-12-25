// A cabeça da Velha no jogo clássico.
// O jogo da velha é pequeno: dá para resolver inteiro (menos de 6 mil posições), então
// "de óculos" ela não calcula por aproximação, ela sabe. Os outros humores erram de propósito.

import { casasLivres, casasQueFecham, com, outra, resultadoDe } from './classico.js';

export const HUMORES = ['cochilando', 'atenta', 'oculos'];

const memoria = new Map();

/**
 * Valor exato da posição para quem vai jogar.
 * valor: 1 vence, 0 empata, -1 perde. passos: em quantos lances a partida acaba com os dois
 * jogando certo (quem vence apressa, quem perde adia).
 */
export function resolver(tabuleiro, vez) {
  const chave = tabuleiro.map((m) => m ?? '-').join('') + vez;
  const guardado = memoria.get(chave);
  if (guardado) return guardado;

  let melhor;
  const fim = resultadoDe(tabuleiro);
  if (fim) {
    melhor = { valor: fim.tipo === 'velha' ? 0 : fim.marca === vez ? 1 : -1, passos: 0 };
  } else {
    for (const casa of casasLivres(tabuleiro)) {
      const r = depoisDe(tabuleiro, vez, casa);
      if (!melhor || prefere(r, melhor)) melhor = r;
    }
  }
  memoria.set(chave, melhor);
  return melhor;
}

/** O que acontece (para `marca`) se ela jogar em `casa`. */
export function depoisDe(tabuleiro, marca, casa) {
  const r = resolver(com(tabuleiro, casa, marca), outra(marca));
  return { valor: 0 - r.valor, passos: r.passos + 1 };
}

function prefere(a, b) {
  if (a.valor !== b.valor) return a.valor > b.valor;
  return a.valor > 0 ? a.passos < b.passos : a.passos > b.passos;
}

/** Todas as jogadas que não estragam nada: mesmo valor e mesma pressa da melhor. */
export function melhoresJogadas(tabuleiro, marca) {
  let melhor = null;
  let casas = [];
  for (const casa of casasLivres(tabuleiro)) {
    const r = depoisDe(tabuleiro, marca, casa);
    if (!melhor || prefere(r, melhor)) { melhor = r; casas = [casa]; }
    else if (!prefere(melhor, r)) casas.push(casa);
  }
  return casas;
}

/** Quantas respostas do outro lado perdem: serve para ela escolher o empate mais espinhoso. */
function armadilhas(tabuleiro, marca, casa) {
  const depois = com(tabuleiro, casa, marca);
  if (resultadoDe(depois)) return 0;
  const outro = outra(marca);
  const livres = casasLivres(depois);
  const erradas = livres.filter((c) => depoisDe(depois, outro, c).valor < 0).length;
  return erradas / livres.length;
}

const sorteiaDe = (lista, sorteio) => lista[Math.min(lista.length - 1, Math.floor(sorteio() * lista.length))];

/**
 * A casa em que a Velha borda. `sorteio` é trocável para os testes.
 * - oculos: perfeita; entre jogadas de igual valor, prefere a que dá mais chance de você errar.
 * - atenta: fecha a fileira e tapa a sua, gosta do meio e dos cantos, mas não vê armadilha dupla.
 * - cochilando: às vezes vê, às vezes não.
 */
export function pensar(tabuleiro, marca, humor = 'atenta', sorteio = Math.random) {
  const livres = casasLivres(tabuleiro);
  if (!livres.length) return -1;

  if (humor === 'oculos') {
    const boas = melhoresJogadas(tabuleiro, marca);
    const notas = boas.map((c) => armadilhas(tabuleiro, marca, c));
    const topo = Math.max(...notas);
    return sorteiaDe(boas.filter((_, i) => notas[i] >= topo - 1e-9), sorteio);
  }

  const vence = casasQueFecham(tabuleiro, marca);
  const tapa = casasQueFecham(tabuleiro, outra(marca));

  if (humor === 'atenta') {
    if (vence.length) return sorteiaDe(vence, sorteio);
    if (tapa.length) return sorteiaDe(tapa, sorteio);
    if (!tabuleiro[4] && sorteio() < 0.6) return 4;
    const cantos = livres.filter((c) => c !== 4 && c % 2 === 0);
    if (cantos.length && sorteio() < 0.7) return sorteiaDe(cantos, sorteio);
    return sorteiaDe(livres, sorteio);
  }

  if (vence.length && sorteio() < 0.55) return sorteiaDe(vence, sorteio);
  if (tapa.length && sorteio() < 0.35) return sorteiaDe(tapa, sorteio);
  return sorteiaDe(livres, sorteio);
}

/**
 * O que uma jogada teve de interessante, para a Velha comentar com propriedade.
 * Recebe o tabuleiro de antes, a casa e a marca.
 */
export function reparar(antes, casa, marca) {
  const outro = outra(marca);
  const depois = com(antes, casa, marca);
  const fechava = casasQueFecham(antes, marca);
  const ameacava = casasQueFecham(antes, outro);
  const agora = casasQueFecham(depois, marca);
  const fim = resultadoDe(depois);
  return {
    lance: antes.filter(Boolean).length + 1,
    lugar: casa === 4 ? 'meio' : casa % 2 === 0 ? 'canto' : 'lado',
    fim: fim?.tipo ?? null,
    tapou: ameacava.includes(casa),
    passouBatido: !fim && fechava.length > 0,
    deixouAberta: !fim && ameacava.length > 0 && !ameacava.includes(casa),
    armou: !fim && agora.length === 1,
    armouDupla: !fim && agora.length >= 2,
    errou: !fim && depoisDe(antes, marca, casa).valor < resolver(antes, marca).valor,
  };
}
