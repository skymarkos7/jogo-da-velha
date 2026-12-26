# Jogo da Velha

Um jogo da velha bordado, contra a própria Velha. Cada jogada é um ponto dado na hora num pano preso em bastidor: o X é ponto-cruz, o O é ponto corrente. Três em fila ganha. Empatou, deu velha, e o ponto é dela.

**Jogar: [velha.marcos7.dev](https://velha.marcos7.dev)**

[![Uma partida inteira: a agulha borda cada X em vermelho, a Velha responde em azul, o pano enche e ela dá risada](docs/jogando.gif)](https://velha.marcos7.dev)

## O que dá para fazer

- **Clássico**, contra a Velha ou entre duas pessoas no mesmo aparelho. Ela joga cochilando, atenta ou de óculos. De óculos ela nunca perde: os testes percorrem todas as partidas possíveis.
- **Sem fim**: cada um só tem três pontos no pano. O quarto solta o mais antigo, então não existe empate.
- **Colcha**: nove jogos em um. A casa em que você borda manda o outro para aquele retalho.
- Desfazer, som, seis cores de linha e placar em fita métrica, tudo guardado no navegador.
- Teclado: setas andam, Enter borda, 1 a 9 vão direto na casa, Ctrl+Z desfaz.
- Sem WebGL, o mesmo jogo aparece bordado em SVG. Com "reduzir movimento" ligado, nada se mexe sozinho. `?plano` no endereço abre direto o SVG.

## Rodar

Não tem build nem dependência para instalar. Basta servir a pasta:

```
python3 -m http.server 8080
```

E os testes das regras e da cabeça da Velha (Node 20 ou mais novo):

```
node --test testes/*.test.js
```

## Onde está cada coisa

| Pasta | O que tem |
| --- | --- |
| `js/jogo` | regras, a cabeça da Velha e o placar, sem nada de tela |
| `js/velha` | falas, caras do retrato e atuação |
| `js/cena` | a mesa em 3D: tecido, linha, agulha, bastidor, luz da tarde |
| `js/pano` | o mesmo palco em SVG, para quem não tem WebGL |
| `js/principal.js` | junta tudo |
| `vendor`, `ferramentas` | o pedaço do three.js que o jogo usa e como refazer o recorte |

## Como era

A primeira versão foi feita num fim de semana de junho de 2024. O README dela dizia só "weekend fun".

<img src="playing.gif" width="520" alt="A primeira versão do jogo">

## Licenças

[three.js](https://threejs.org), sob licença MIT. As letras Overlock e Playwrite BR, sob a SIL Open Font License. Os textos estão em `vendor` e `fontes`.
