import test from 'node:test';
import assert from 'node:assert/strict';
import { LINHAS, casasLivres, casasQueFecham, desfazer, jogar, novaPartida, podeJogar } from '../js/jogo/classico.js';

const joga = (casas, comeca = 'X') => casas.reduce(jogar, novaPartida(comeca));

test('as oito fileiras vencem, para as duas marcas', () => {
  for (const linha of LINHAS) {
    for (const comeca of ['X', 'O']) {
      const fora = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !linha.includes(c));
      const p = joga([linha[0], fora[0], linha[1], fora[1], linha[2]], comeca);
      assert.deepEqual(p.resultado, { tipo: 'vitoria', marca: comeca, linha });
    }
  }
});

test('pano cheio sem fileira dá velha', () => {
  const p = joga([0, 1, 2, 4, 3, 5, 7, 6, 8]);
  assert.deepEqual(p.resultado, { tipo: 'velha' });
  assert.equal(casasLivres(p.tabuleiro).length, 0);
});

test('a nona jogada pode vencer: não é velha', () => {
  const p = joga([0, 1, 2, 3, 4, 5, 7, 6, 8]);
  assert.equal(p.lances.length, 9);
  assert.equal(p.resultado.tipo, 'vitoria');
});

test('jogada proibida não muda nada', () => {
  const p = joga([4]);
  for (const casa of [4, -1, 9, 1.5, NaN, undefined, '0']) {
    assert.equal(podeJogar(p, casa), false);
    assert.equal(jogar(p, casa), p);
  }
  const acabou = joga([0, 3, 1, 4, 2]);
  assert.equal(jogar(acabou, 8), acabou);
});

test('a partida anterior continua intacta depois de jogar', () => {
  const p = novaPartida();
  jogar(p, 0);
  assert.equal(p.tabuleiro[0], null);
  assert.equal(p.lances.length, 0);
});

test('desfazer volta lance, vez e resultado', () => {
  const fim = joga([0, 3, 1, 4, 2], 'O');
  const antes = desfazer(fim);
  assert.equal(antes.resultado, null);
  assert.equal(antes.vez, 'O');
  assert.equal(antes.tabuleiro[2], null);
  assert.deepEqual(desfazer(fim, 99), novaPartida('O'));
});

test('casas que fecham fileira', () => {
  const p = joga([0, 3, 1, 4]);
  assert.deepEqual(casasQueFecham(p.tabuleiro, 'X'), [2]);
  assert.deepEqual(casasQueFecham(p.tabuleiro, 'O'), [5]);
});
