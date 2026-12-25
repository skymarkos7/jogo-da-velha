// Os jogos da cesta, todos com o mesmo jeito de usar.

import * as classico from './classico.js';
import * as cabeca from './cabeca.js';
import * as semfim from './semfim.js';
import * as colcha from './colcha.js';

let trabalhador;
let pedidos = 0;

/** Pede a jogada da colcha ao trabalhador; se ele não puder existir, pensa aqui mesmo, mais curto. */
function pensarNaColcha(partida, humor) {
  if (humor !== 'oculos') return Promise.resolve(colcha.pensar(partida, humor));
  const aqui = () => colcha.pensar(partida, humor, { tempo: 130 });
  if (trabalhador === null) return Promise.resolve(aqui());
  return new Promise((resolve) => {
    const id = ++pedidos;
    const desiste = () => { trabalhador = null; resolve(aqui()); };
    try { trabalhador ??= new Worker(new URL('./trabalhador.js', import.meta.url), { type: 'module' }); } catch { desiste(); return; }
    const prazo = setTimeout(desiste, 4000);
    trabalhador.onerror = () => { clearTimeout(prazo); desiste(); };
    trabalhador.onmessage = ({ data }) => { if (data.id === id) { clearTimeout(prazo); resolve(data.casa); } };
    trabalhador.postMessage({ id, partida, humor, tempo: 450 });
  });
}

export const JOGOS = {
  classico: {
    nome: 'Clássico', tabuleiro: 'classico', dica: 'Três em fila. Empate é ponto da Velha.',
    ...classico,
    pensar: async (p, humor) => cabeca.pensar(p.tabuleiro, p.vez, humor),
    reparar: (p, casa) => cabeca.reparar(p.tabuleiro, casa, p.vez),
  },
  semfim: {
    nome: 'Sem fim', tabuleiro: 'classico', dica: 'Só três pontos de cada um. O quarto solta o mais antigo.',
    ...semfim,
    pensar: async (p, humor) => semfim.pensar(p, humor),
    reparar: (p, casa) => semfim.reparar(p, casa),
  },
  colcha: {
    nome: 'Colcha', tabuleiro: 'colcha', dica: 'Nove jogos em um. A casa em que você borda manda o outro para aquele retalho.',
    ...colcha,
    pensar: pensarNaColcha,
    reparar: () => null,
  },
};
