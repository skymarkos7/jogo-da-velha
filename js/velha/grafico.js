// Gráfico de ponto-cruz do retrato, sem olhos, sobrancelhas e boca (esses mudam: ver retrato.js).
// Cada letra é um ponto, cada letra tem sua linha. O ponto final é pano à mostra.

export const CORES = {
  a: '#c98a5e', // pele
  b: '#e0a878', // pele na luz
  c: '#a9683f', // pele na sombra
  d: '#7f4a2d', // ruga
  r: '#c9654c', // bochecha
  n: '#5d3220', // cílio
  H: '#f4f1ea', // cabelo na luz
  h: '#d3d2d2', // cabelo
  g: '#a5a7b0', // cabelo na sombra
  G: '#777b8a', // raiz do cabelo
  w: '#fbf6ea', // branco do olho
  i: '#4a2a1a', // menina do olho, borda
  k: '#22140f', // menina do olho
  l: '#a5423f', // lábio
  L: '#7a2b2e', // lábio na sombra
  t: '#fffaf0', // dentes
  v: '#cf6a62', // lábio de baixo
  B: '#1d4f91', // chita
  D: '#143a6e', // chita na sombra
  P: '#e2487a', // flor
  p: '#f38fb0', // flor, miolo
  Y: '#f4b92f', // pólen
  V: '#2e8050', // folha
  W: '#fdf8ee', // renda
  e: '#cfd6e2', // renda na sombra
  O: '#2a2730', // aro dos óculos
  q: '#f0d9a8', // brilho da lente
  R: '#c8203c', // flor encarnada e brinco
  S: '#8f1230', // linha dos sinais
};

export const BASE = [
  '............................................................',
  '............................................................',
  '............................................................',
  '...........................hhhhhhhgg........................',
  '..........................hhgggggghhg.......................',
  '.........................hgHHHHHHHghhg......................',
  '........................hgHHHhhhHHHghhg.....................',
  '........................gHHHhhhhhHHHghg.....................',
  '........................gHHhhgHHhhHHghH.....................',
  '........................gHHhhgHhhHHghhH.....................',
  '........................gHHhhgHHHHHghhg.....................',
  '........................GHHHhhggggghhHg.....................',
  '.........................gggggGGGGGhHg......................',
  '.......................ggggGGGGGGGGGG.......................',
  '.....................gghhhgHHggHHghhhGG.....................',
  '....................gHhhhggHhgghHgghhhHG....................',
  '...................ggHhhggccccccccgghhHgG...................',
  '..................ggHhhhcccccaaccccchhhHgG..................',
  '.................ggHHhccbbbbbaaaaaaacchHHgG.................',
  '................ggHHhcaaaaaccccccaaaaachHHGG................',
  '................ggHHcaaaaaaaaaaaaaaaaaccHHgG................',
  '................gHHhaaaaaaaaaaaaaaaaaaachhhG................',
  '...............gHHhcaaaaaaaaaaaaaaaaaaacchhhG...............',
  '...............gHHhaaaaaaaaaaaaaaaaaaaacchhhG...............',
  '...............gHhcaaaaaaaaaaaaaaaaaaaaacchhG...............',
  '...............gccaaaaaaaaaaaaaaaaaaaaaaccccG...............',
  '...............gaaaaaaaaaaaaabaaaaaaaaaaccccG...............',
  '...............gadaaaaaaaaaaabaacaaaaaaaccdcG...............',
  '................acaaaaaaaaaaabaacaaaaaaaccdc................',
  '................aaaaaaaaaaaabbaaacaaaaaacccc................',
  '................gaabbbbbaaaabbbaaccaaaaacccG................',
  '.................RabbbbbbaacabbaaccaaaaaccR.................',
  '.................RaabbbbcaaaddccddadaaaaccR.................',
  '..................aaaaacaaaaaaaaaaaadaaacc..................',
  '..................aaaaacaaaaaaaaaaaadaaacc..................',
  '...................aaacaaaaaaaaaaaaaadacc...................',
  '...................aaacaaaaaaaaaaaaaadacc...................',
  '....................aaaaaaaaaaaaaaaaaacc....................',
  '.....................aaaaaaaaaaaaaaaacc.....................',
  '......................aaaaaabbbccccccc......................',
  '........................cccccccccccc........................',
  '........................ddccccccccdd........................',
  '........................cccccccccccc........................',
  '........................cccccdcccccc........................',
  '...................BBW.ccccccdccccccc.WDD...................',
  '................BBBBBWWccccccdcccccccWWBBBDD................',
  '.............BBBBBBBBWeWccccccccccccWeWBBBBBBDD.............',
  '..........BBBBBBBBBBBBBWWWccccccccWWWBBBBBBBBBBBDD..........',
  '.......BBBBBBVVBBBBBBBBWeWWccccccWWeWBBBBBBBBBBBBBBDD.......',
  '......BBBBBBVVBBBBBBBBBBBWeWccccWeWBBBBBBBBBBBBBBBBBDD......',
  '.....BBBBBBBBBBPPBPPBBBVBBBWWccWWBBBBBBBBBBBBBBVVBBBBDD.....',
  '....BBBBBBBBBBPPPPPPPBVVVBBWeWWeWBBBBVVBPPBPPBBBVVBBBBDD....',
  '...BBBBBBBBBBBPPpYpPPBVBBBBBBWWBBBBBVVBPPPPPPPBBBBBBBBDDD...',
  '...BBBBBBBBBBBBPYYYPBBBBBBBBBWWBBBBBBBBPPpYpPPBBBBBBBBBDD...',
  '..BBBBBBBBBBBBPPpYpPPBBBBVBBRRBRRBVBBBBBPYYYPBBBBBBBBBBBDD..',
  '.BBBBRRBRRBBBBPPPPPPPBBBVBBRRRRRRRBVBBBPPpYpPPBBBBBBBBBBBDD.',
  '.BBBRRRRRRRBBBBPPBPPBBBBBBBRRWYWRRBBBBBPPPPPPPBBBBRRBRRBBDD.',
  '.BBBRRWYWRRBVVBBBBBBBVVVBBBBRYYYRBBBBBBBPPBPPBBVBRRRRRRRBDD.',
  '.BBBBRYYYRBBVBBBBBBBBBVBBBBRRWYWRRBBBBBBBBBBBBVVBRRWYWRRBDD.',
  '.BBBRRWYWRRBBBBBBBBBBBBBBBBRRRRRRRBBVBBBBBBBBBBBBBRYYYRBBDD.',
];
