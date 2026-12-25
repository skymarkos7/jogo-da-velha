import test from 'node:test';
import assert from 'node:assert/strict';
import { fitas, lerPlacar, placarVazio, pontuar } from '../js/jogo/placar.js';
import { FALAS, assuntoDaMinha, assuntoDaSua, assuntoDoFim, escolher } from '../js/velha/falas.js';
import { reparar } from '../js/jogo/cabeca.js';

const vitoria = (marca) => ({ tipo: 'vitoria', marca, linha: [0, 1, 2] });

test('empate é ponto da Velha', () => {
  let p = placarVazio();
  p = pontuar(p, 'velha', { tipo: 'velha' });
  p = pontuar(p, 'velha', vitoria('O'));
  p = pontuar(p, 'velha', vitoria('X'));
  const [voce, velha] = fitas(p, 'velha', {});
  assert.equal(voce.pontos, 1);
  assert.equal(velha.pontos, 2);
  assert.equal(velha.empates, 1);
  assert.equal(p.dupla.V, 0);
});

test('entre duas pessoas são três fitas, e a dela só cresce no empate', () => {
  let p = pontuar(placarVazio(), 'dupla', { tipo: 'velha' });
  p = pontuar(p, 'dupla', vitoria('O'));
  assert.deepEqual(fitas(p, 'dupla', { X: 'Ana', O: 'Rui' }).map((f) => [f.nome, f.pontos]), [['Ana', 0], ['Rui', 1], ['Velha', 1]]);
});

test('desfazer a última jogada devolve o ponto, sem ficar negativo', () => {
  const p = pontuar(placarVazio(), 'velha', vitoria('X'));
  assert.deepEqual(pontuar(p, 'velha', vitoria('X'), -1), placarVazio());
  assert.deepEqual(pontuar(placarVazio(), 'velha', vitoria('X'), -1), placarVazio());
  assert.equal(pontuar(p, 'velha', null), p);
});

test('placar guardado estragado não quebra o jogo', () => {
  assert.deepEqual(lerPlacar(null), placarVazio());
  assert.deepEqual(lerPlacar({ velha: { X: '9', O: -2, V: 1.5 }, dupla: 'oi' }), placarVazio());
  assert.equal(lerPlacar({ velha: { X: 4 } }).velha.X, 4);
});

test('falas: ao menos oitenta, curtas e sem repetição', () => {
  const todas = Object.values(FALAS).flat();
  assert.ok(todas.length >= 80, `${todas.length} falas`);
  assert.equal(new Set(todas).size, todas.length);
  for (const f of todas) assert.ok(f.length <= 64, `longa (${f.length}): ${f}`);
});

test('ela não repete o que acabou de dizer', () => {
  const ditas = [];
  for (let i = 0; i < FALAS.suaVez.length; i++) {
    const f = escolher('suaVez', ditas);
    assert.ok(!ditas.includes(f));
    ditas.push(f);
  }
  assert.ok(FALAS.suaVez.includes(escolher('suaVez', ditas)));
  assert.equal(escolher('assunto que não existe'), '');
});

test('todo assunto que o jogo pede existe', () => {
  const vazio = Array(9).fill(null);
  const r = reparar(vazio, 4, 'X');
  assert.equal(assuntoDaSua(r), 'meio');
  const flags = ['armouDupla', 'passouBatido', 'tapou', 'deixouAberta', 'armou'];
  for (const f of flags) assert.ok(FALAS[assuntoDaSua({ lance: 5, [f]: true })]);
  for (const f of [...flags, 'nada']) assert.ok(FALAS[assuntoDaMinha({ [f]: true })]);
  for (const humor of ['cochilando', 'atenta', 'oculos']) {
    for (const n of [1, 2, 3, 4]) {
      for (const fim of [vitoria('X'), vitoria('O'), { tipo: 'velha' }]) assert.ok(FALAS[assuntoDoFim(fim, humor, n)]);
    }
  }
});
