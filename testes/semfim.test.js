import test from 'node:test';
import assert from 'node:assert/strict';
import { desfazer, jogar, novaPartida, pensar, podeJogar, queFecham, resolverTudo, vaiSoltar, valorDaJogada, valorDe } from '../js/jogo/semfim.js';

const joga = (casas, comeca = 'X') => casas.reduce(jogar, novaPartida(comeca));

test('o quarto ponto solta o primeiro, e a casa só vaga depois da jogada', () => {
  const p = joga([0, 1, 4, 3, 5, 6]);           // X: 0 4 5, O: 1 3 6
  assert.equal(vaiSoltar(p), 0);
  assert.equal(podeJogar(p, 0), false);
  const q = jogar(p, 7);
  assert.equal(q.soltou, 0);
  assert.equal(q.tabuleiro[0], null);
  assert.deepEqual(q.filas.X, [4, 5, 7]);
  assert.equal(q.tabuleiro.filter(Boolean).length, 6);
});

test('fileira que dependia do ponto solto não vale', () => {
  const p = joga([0, 3, 1, 4, 8, 6]);           // X: 0 1 8; jogar no 2 solta o 0
  assert.equal(jogar(p, 2).resultado, null);
  assert.ok(!queFecham(p, 'X').includes(2));
});

test('vence com três em fila e desfazer devolve o ponto solto', () => {
  const p = joga([0, 1, 4, 3, 5, 6, 7]);
  assert.equal(desfazer(p).tabuleiro[0], 'X');
  const v = joga([0, 3, 1, 4, 2]);
  assert.deepEqual(v.resultado, { tipo: 'vitoria', marca: 'X', linha: [0, 1, 2] });
  assert.equal(jogar(v, 8), v);
});

test('a tabela é coerente: quem tem vitória forçada vence mesmo contra a melhor defesa', () => {
  resolverTudo();
  let conferidas = 0;
  let semente = 11;
  const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 400; n++) {
    let p = novaPartida();
    while (p.lances.length < 6 + (n % 5) && !p.resultado) { const l = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => podeJogar(p, c)); p = jogar(p, l[Math.floor(sorte() * l.length)]); }
    if (p.resultado) continue;
    const v = valorDe(p);
    if (v <= 0) continue;
    const quem = p.vez;
    let passos = 0;
    while (!p.resultado && passos++ < v + 1) p = jogar(p, pensar(p, 'oculos', sorte));
    assert.equal(p.resultado?.marca, quem);
    assert.equal(passos <= v + 1, true);
    conferidas++;
  }
  assert.ok(conferidas > 60, `só ${conferidas}`);
});

test('de óculos ela nunca escolhe jogada que perde tendo outra que não perde', () => {
  let semente = 5;
  const sorte = () => (semente = (semente * 48271) % 2147483647) / 2147483647;
  for (let n = 0; n < 300; n++) {
    let p = novaPartida(n % 2 ? 'X' : 'O');
    while (!p.resultado && p.lances.length < 40) {
      const l = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => podeJogar(p, c));
      if (p.vez === 'O') {
        const c = pensar(p, 'oculos', sorte);
        if (valorDaJogada(p, c) < 0) assert.ok(l.every((x) => valorDaJogada(p, x) < 0));
        p = jogar(p, c);
      } else p = jogar(p, l[Math.floor(sorte() * l.length)]);
    }
  }
});
