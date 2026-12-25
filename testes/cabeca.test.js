import test from 'node:test';
import assert from 'node:assert/strict';
import { casasLivres, jogar, novaPartida, resultadoDe } from '../js/jogo/classico.js';
import { depoisDe, HUMORES, melhoresJogadas, pensar, reparar, resolver } from '../js/jogo/cabeca.js';

const joga = (casas, comeca = 'X') => casas.reduce(jogar, novaPartida(comeca));

test('jogo vazio dá velha quando os dois acertam', () => {
  assert.equal(resolver(Array(9).fill(null), 'X').valor, 0);
});

// Percorre TODAS as partidas possíveis contra a Velha de óculos: todas as respostas de quem joga
// e, do lado dela, todas as jogadas que ela poderia sortear.
test('de óculos a Velha não perde nenhuma partida possível', () => {
  let partidas = 0;
  const finais = { ela: 0, velha: 0, voce: 0 };
  const segue = (p) => {
    if (p.resultado) {
      partidas++;
      if (p.resultado.tipo === 'velha') finais.velha++;
      else finais[p.resultado.marca === 'O' ? 'ela' : 'voce']++;
      return;
    }
    const casas = p.vez === 'O' ? melhoresJogadas(p.tabuleiro, 'O') : casasLivres(p.tabuleiro);
    for (const c of casas) segue(jogar(p, c));
  };
  segue(novaPartida('X'));
  segue(novaPartida('O'));
  assert.equal(finais.voce, 0);
  assert.ok(finais.ela > 0 && finais.velha > 0);
  assert.ok(partidas > 2000, `só ${partidas} partidas`);
});

test('de óculos ela só escolhe entre as melhores jogadas, qualquer que seja a sorte', () => {
  for (const sorte of [0, 0.3, 0.6, 0.999]) {
    const segue = (p) => {
      if (p.resultado) return assert.notEqual(p.resultado.marca, 'X');
      if (p.vez === 'O') return segue(jogar(p, pensar(p.tabuleiro, 'O', 'oculos', () => sorte)));
      for (const c of casasLivres(p.tabuleiro)) segue(jogar(p, c));
    };
    segue(novaPartida('X'));
    segue(novaPartida('O'));
  }
});

test('em qualquer humor ela só borda em casa livre', () => {
  for (const humor of HUMORES) {
    for (let n = 0; n < 400; n++) {
      let p = novaPartida(n % 2 ? 'X' : 'O');
      while (!p.resultado) {
        const casa = pensar(p.tabuleiro, p.vez, humor);
        assert.equal(p.tabuleiro[casa], null);
        p = jogar(p, casa);
      }
    }
  }
  assert.equal(pensar(Array(9).fill('X'), 'O', 'atenta'), -1);
});

test('atenta fecha a própria fileira antes de tapar a sua', () => {
  const p = joga([0, 3, 1, 4, 8]);
  for (let i = 0; i < 30; i++) assert.equal(pensar(p.tabuleiro, 'O', 'atenta'), 5);
});

// Os humores precisam ser diferentes de verdade para quem joga direito.
test('cochilando perde bem mais do que atenta, e atenta ainda perde', () => {
  const derrotas = (humor) => {
    let n = 0;
    let semente = 7;
    const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) {
      let p = novaPartida(i % 2 ? 'X' : 'O');
      while (!p.resultado) p = jogar(p, pensar(p.tabuleiro, p.vez, p.vez === 'X' ? 'oculos' : humor, sorte));
      if (p.resultado.marca === 'X') n++;
    }
    return n / 1500;
  };
  const sono = derrotas('cochilando');
  const atenta = derrotas('atenta');
  assert.ok(sono > 0.6, `cochilando perdeu ${sono}`);
  assert.ok(atenta > 0.05 && atenta < 0.45, `atenta perdeu ${atenta}`);
  assert.equal(derrotas('oculos'), 0);
});

test('ela repara no que você fez', () => {
  const tapou = joga([0, 4, 8, 2]);
  assert.equal(reparar(tapou.tabuleiro, 6, 'X').tapou, true);
  assert.equal(reparar(tapou.tabuleiro, 6, 'X').armouDupla, true);
  assert.equal(reparar(tapou.tabuleiro, 1, 'X').deixouAberta, true);

  const podia = joga([0, 3, 1, 5]);
  const r = reparar(podia.tabuleiro, 8, 'X');
  assert.equal(r.passouBatido, true);
  assert.equal(r.deixouAberta, true);
  assert.equal(r.errou, true);
  assert.equal(reparar(podia.tabuleiro, 2, 'X').fim, 'vitoria');
  assert.equal(reparar(Array(9).fill(null), 4, 'X').lugar, 'meio');
});

test('o valor de cada casa bate com jogar até o fim', () => {
  const p = joga([0, 4]);
  for (const c of casasLivres(p.tabuleiro)) {
    const { valor } = depoisDe(p.tabuleiro, 'X', c);
    let q = jogar(p, c);
    while (!q.resultado) q = jogar(q, melhoresJogadas(q.tabuleiro, q.vez)[0]);
    const fim = resultadoDe(q.tabuleiro);
    assert.equal(valor, fim.tipo === 'velha' ? 0 : fim.marca === 'X' ? 1 : -1);
  }
});
