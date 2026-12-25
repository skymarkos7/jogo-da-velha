import test from 'node:test';
import assert from 'node:assert/strict';
import { abertos, desfazer, jogar, jogaveis, novaPartida, pensar, podeJogar } from '../js/jogo/colcha.js';

const joga = (casas, comeca = 'X') => casas.reduce((p, c) => { assert.ok(podeJogar(p, c), `casa ${c}`); return jogar(p, c); }, novaPartida(comeca));
const c = (r, i) => r * 9 + i;

test('a casa manda o outro para o retalho de mesma posição', () => {
  const p = joga([c(4, 2)]);
  assert.equal(p.ativo, 2);
  assert.deepEqual(abertos(p), [2]);
  assert.equal(podeJogar(p, c(3, 0)), false);
  assert.equal(jogar(p, c(3, 0)), p);
  assert.equal(jogaveis(p).length, 9);
});

test('retalho decidido libera a escolha do próximo', () => {
  // X joga em 0,1 e 2 do retalho 0; O é mandado de volta para ele
  const p = joga([c(0, 1), c(1, 0), c(0, 2), c(2, 0), c(0, 0)]);
  assert.equal(p.retalhos[0], 'X');
  assert.deepEqual(p.tomou, { retalho: 0, por: 'X' });
  assert.equal(p.ativo, null); // mandaria para o 0, que já fechou
  assert.equal(podeJogar(p, c(0, 5)), false);
  assert.deepEqual(abertos(p), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('desfazer refaz retalhos e destino', () => {
  const p = joga([c(0, 1), c(1, 0), c(0, 2), c(2, 0), c(0, 0)]);
  const q = desfazer(p);
  assert.equal(q.retalhos[0], null);
  assert.equal(q.ativo, 0);
  assert.equal(q.vez, 'X');
});

test('partidas inteiras terminam certo, com os três humores', () => {
  let semente = 3;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  for (const humor of ['cochilando', 'atenta']) {
    for (let n = 0; n < 12; n++) {
      let p = novaPartida(n % 2 ? 'X' : 'O');
      while (!p.resultado) {
        const l = jogaveis(p);
        assert.ok(l.length > 0);
        const casa = p.vez === 'O' ? pensar(p, humor, { sorteio }) : l[Math.floor(sorteio() * l.length)];
        assert.ok(podeJogar(p, casa));
        p = jogar(p, casa);
      }
      if (p.resultado.tipo === 'vitoria') assert.ok(p.resultado.linha.every((r) => p.retalhos[r] === p.resultado.marca));
      else assert.ok(p.retalhos.every(Boolean));
    }
  }
});

test('de óculos ela joga no tempo combinado e vence quem joga ao acaso', () => {
  let semente = 9;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  let vitorias = 0;
  for (let n = 0; n < 6; n++) {
    let p = novaPartida(n % 2 ? 'X' : 'O');
    while (!p.resultado) {
      const l = jogaveis(p);
      if (p.vez === 'O') {
        const t = performance.now();
        const casa = pensar(p, 'oculos', { tempo: 25, sorteio });
        assert.ok(performance.now() - t < 400);
        assert.ok(podeJogar(p, casa));
        p = jogar(p, casa);
      } else p = jogar(p, l[Math.floor(sorteio() * l.length)]);
    }
    if (p.resultado.marca === 'O') vitorias++;
  }
  assert.ok(vitorias >= 5, `venceu ${vitorias} de 6`);
});
