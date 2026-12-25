// O que fica guardado no aparelho: placar, nomes, linha, humor, som.
// Navegador pode negar armazenamento (aba anônima, quadro isolado); aí o jogo só não lembra.

const CHAVE = 'jogo-da-velha';

export function ler() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) ?? {}; } catch { return {}; }
}

export function guardar(parte) {
  try { localStorage.setItem(CHAVE, JSON.stringify({ ...ler(), ...parte })); } catch { /* sem memória, sem problema */ }
}
