## weekend fun

play on: https://jogo.skymarkos7.com/velha

<img src="img/capa.jpg" alt="O bastidor com a partida bordada em vermelho e azul, e o retrato da Velha em ponto-cruz" />

Jogo da velha bordado. Cada jogada é um ponto dado na hora num pano preso em bastidor, contra a própria Velha.
X é ponto-cruz, O é ponto corrente. Três em fila ganha. Empatou, deu velha, e o ponto é dela.

### O que dá para fazer

- **Clássico**, contra a Velha ou entre duas pessoas no mesmo aparelho. Ela joga cochilando, atenta ou de óculos. De óculos ela nunca perde: os testes percorrem todas as partidas possíveis.
- **Sem fim**: cada um só tem três pontos no pano. O quarto solta o mais antigo, então não existe empate.
- **Colcha**: nove jogos em um. A casa em que você borda manda o outro para aquele retalho.
- Desfazer, som, seis cores de linha e placar em fita métrica, tudo guardado no navegador.
- Teclado: setas andam, Enter borda, 1 a 9 vão direto na casa, Ctrl+Z desfaz.
- Sem WebGL, o mesmo jogo aparece bordado em SVG. Com "reduzir movimento" ligado, nada se mexe sozinho. `?plano` no endereço abre direto o SVG.

### Rodar

Não tem build nem dependência para instalar. Basta servir a pasta:

```
python3 -m http.server 8080
```

E os testes das regras e da cabeça da Velha (Node 20 ou mais novo):

```
node --test testes/*.test.js
```

### Onde está cada coisa

| Pasta | O que tem |
| --- | --- |
| `js/jogo` | regras, a cabeça da Velha e o placar, sem nada de tela |
| `js/velha` | falas, caras do retrato e atuação |
| `js/cena` | a mesa em 3D: tecido, linha, agulha, bastidor, luz da tarde |
| `js/pano` | o mesmo palco em SVG, para quem não tem WebGL |
| `js/principal.js` | junta tudo |
| `vendor`, `ferramentas` | o pedaço do three.js que o jogo usa e como refazer o recorte |

### Próximos passos

- Jogo dos botões (três peças que andam no pano)
- Partida por carta: cada jogada viaja num link
- Problema do dia e mostruário dos panos terminados
- Funcionar sem internet

### Como era

<img src="playing.gif" alt="A primeira versão do jogo" />

Bibliotecas e letras: [three.js](https://threejs.org) (MIT), Overlock e Playwrite BR (SIL Open Font License). As licenças estão em `vendor` e `fontes`.
