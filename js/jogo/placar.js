// Placar. Em português, empate é "deu velha": o ponto não é de ninguém, é da Velha.
// Por isso são sempre três contas: X, O e a dela (V).
// Contra a Velha, ela borda o O, então a fita dela soma as vitórias e os empates.

const contas = () => ({ X: 0, O: 0, V: 0 });

export const placarVazio = () => ({ velha: contas(), dupla: contas() });

/** Soma (ou tira, com sinal -1, quando a jogada final é desfeita) o ponto de uma partida. */
export function pontuar(placar, contra, resultado, sinal = 1) {
  if (!resultado) return placar;
  const quem = resultado.tipo === 'velha' ? 'V' : resultado.marca;
  const conta = placar[contra];
  return { ...placar, [contra]: { ...conta, [quem]: Math.max(0, conta[quem] + sinal) } };
}

/** Uma fita por nome, na ordem em que aparecem na mesa. */
export function fitas(placar, contra, nomes) {
  const p = placar[contra];
  if (contra === 'velha') {
    return [
      { id: 'X', nome: 'Você', pontos: p.X, marca: 'X' },
      { id: 'V', nome: 'Velha', pontos: p.O + p.V, marca: 'O', empates: p.V },
    ];
  }
  return [
    { id: 'X', nome: nomes.X, pontos: p.X, marca: 'X' },
    { id: 'O', nome: nomes.O, pontos: p.O, marca: 'O' },
    { id: 'V', nome: 'Velha', pontos: p.V, marca: null, empates: p.V },
  ];
}

/** Aceita só o que parece placar; qualquer outra coisa vira placar zerado. */
export function lerPlacar(dado) {
  const limpo = placarVazio();
  for (const contra of ['velha', 'dupla']) {
    for (const quem of ['X', 'O', 'V']) {
      const n = dado?.[contra]?.[quem];
      if (Number.isInteger(n) && n >= 0 && n < 1e6) limpo[contra][quem] = n;
    }
  }
  return limpo;
}
