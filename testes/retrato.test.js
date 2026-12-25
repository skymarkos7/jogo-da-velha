import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARAS, CORES, LADO, VAZIO, compor } from '../js/velha/retrato.js';

const caras = Array.isArray(CARAS) ? CARAS : Object.keys(CARAS);

test('toda cara, com ou sem óculos, enche o quadro só com linhas que existem', () => {
  const letras = new Set([VAZIO, ...Object.keys(CORES)]);
  for (const cara of caras) {
    for (const oculos of [false, true]) {
      for (const olhar of [[-1, 0], [0, 0], [1, 1]]) {
        const g = compor(cara, { oculos, olhar });
        assert.equal(g.length, LADO * LADO);
        assert.ok(g.every((c) => letras.has(c)), `${cara} usa linha desconhecida`);
      }
    }
  }
});

test('as caras são mesmo diferentes, e os óculos aparecem', () => {
  const vistos = new Set(caras.map((c) => compor(c, {}).join('')));
  assert.equal(vistos.size, caras.length);
  assert.notDeepEqual(compor('serena', { oculos: true }), compor('serena', { oculos: false }));
});
