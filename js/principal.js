// Quem junta tudo: regras, a Velha, o palco (SVG primeiro, 3D quando der), som, placar e botões.

import { JOGOS } from './jogo/cesta.js';
import { HUMORES } from './jogo/cabeca.js';
import { fitas, lerPlacar, placarVazio, pontuar } from './jogo/placar.js';
import { guardar, ler } from './jogo/guardado.js';
import { assuntoDaMinha, assuntoDaSua, assuntoDoFim, escolher } from './velha/falas.js';
import { Atriz } from './velha/atriz.js';
import { Plano } from './pano/plano.js';
import { som, vibrar } from './som.js';

const $ = (id) => document.getElementById(id);
const pedido = new URLSearchParams(location.search);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const estreita = matchMedia('(max-width: 700px)');
const espera = (ms) => new Promise((r) => { setTimeout(r, calmo ? Math.min(ms, 250) : ms); });

const LINHAS = [
  { nome: 'encarnada', cor: '#c01f38' },
  { nome: 'anil', cor: '#1d4a9e' },
  { nome: 'verde', cor: '#1f7448' },
  { nome: 'ocre', cor: '#c97c12' },
  { nome: 'rosa', cor: '#d43f7a' },
  { nome: 'uva', cor: '#5c3585' },
];

// -------------------------------------------------------------- estado

const lembrado = ler();
const umDe = (v, lista, senao) => (lista.includes(v) ? v : senao);
const cores = LINHAS.map((l) => l.cor);
const estado = {
  jogo: umDe(lembrado.jogo, Object.keys(JOGOS), 'classico'),
  contra: umDe(lembrado.contra, ['velha', 'dupla'], 'velha'),
  humor: umDe(lembrado.humor, HUMORES, 'atenta'),
  cores: { X: umDe(lembrado.cores?.X, cores, cores[0]), O: umDe(lembrado.cores?.O, cores, cores[1]) },
  nomes: { X: String(lembrado.nomes?.X ?? '').slice(0, 14), O: String(lembrado.nomes?.O ?? '').slice(0, 14) },
  som: lembrado.som !== false,
  placar: lerPlacar(lembrado.placar ?? placarVazio()),
  comeca: 'X',
  partida: null,
  seguidas: { quem: '', n: 0 },
  desfeitos: 0,
};
if (estado.cores.X === estado.cores.O) estado.cores = { X: cores[0], O: cores[1] };

let palco;
let volta = 0;        // cada partida, jogada ou desfazer começa uma volta nova; as antigas param sozinhas
let naFila = null;    // jogada feita enquanto a Velha ainda pensava
let focado = null;    // retalho aproximado, em tela estreita
let foco = 4;         // casa com o foco do teclado
const J = () => JOGOS[estado.jogo];
const nomeDe = (m) => (estado.contra === 'velha' ? (m === 'X' ? 'Você' : 'A Velha') : estado.nomes[m] || (m === 'X' ? 'quem borda X' : 'quem borda O'));
const humana = (m) => estado.contra === 'dupla' || m === 'X';
const salvar = () => guardar({ jogo: estado.jogo, contra: estado.contra, humor: estado.humor, cores: estado.cores, nomes: estado.nomes, som: estado.som, placar: estado.placar });

// -------------------------------------------------------------- fala

const ditas = [];
let calada = 0;
function falar(assunto, nome) {
  const f = escolher(assunto, ditas);
  if (!f) return;
  ditas.push(f);
  if (ditas.length > 24) ditas.shift();
  const p = $('fala');
  p.textContent = f.replace('{nome}', nome ?? '').replace(/^./, (c) => c.toUpperCase());
  p.classList.remove('nova');
  void p.offsetWidth;
  p.classList.add('nova');
  calada = performance.now();
}
const avisar = (t) => { $('avisos').textContent = t; };

const atriz = new Atriz((g) => palco?.retratar(g), { calmo });
atriz.humor = estado.humor;

// -------------------------------------------------------------- casas: botões de verdade em cima do bordado

const total = () => (estado.jogo === 'colcha' ? 81 : 9);
const marcaEm = (n) => (estado.jogo === 'colcha' ? estado.partida.casas[n] : estado.partida.tabuleiro[n]);
const POSICAO = ['de cima, à esquerda', 'de cima, no meio', 'de cima, à direita', 'do lado esquerdo', 'do centro', 'do lado direito', 'de baixo, à esquerda', 'de baixo, no meio', 'de baixo, à direita'];

function criarCasas() {
  const caixa = $('casas');
  caixa.replaceChildren(...Array.from({ length: total() }, (_, n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.n = n;
    return b;
  }));
  foco = total() === 81 ? 40 : 4;
  document.body.classList.toggle('colcha', estado.jogo === 'colcha');
}

function porCasas() {
  const bs = $('casas').children;
  palco.casas().forEach((r, i) => { Object.assign(bs[i].style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.l}px`, height: `${r.a}px` }); });
}

function rotular() {
  const p = estado.partida;
  const solta = J().vaiSoltar && !p.resultado ? J().vaiSoltar(p) : null;
  [...$('casas').children].forEach((b, n) => {
    const m = marcaEm(n);
    const onde = estado.jogo === 'colcha' ? `Retalho ${POSICAO[Math.floor(n / 9)]}, casa ${POSICAO[n % 9]}` : `Casa ${POSICAO[n]}`;
    b.setAttribute('aria-label', `${onde}: ${m ? `${m}, ${nomeDe(m)}${n === solta ? ', solta na próxima jogada' : ''}` : 'vazia'}`);
    b.setAttribute('aria-disabled', String(!J().podeJogar(p, n)));
    b.tabIndex = n === foco ? 0 : -1;
  });
  $('desfazer').disabled = !quantosVoltar();
}

/** O que o palco precisa para mostrar a partida atual de uma vez. */
function situacao() {
  const p = estado.partida;
  const colcha = estado.jogo === 'colcha';
  const marcas = [];
  for (let n = 0; n < total(); n++) if (marcaEm(n) && !(colcha && p.retalhos[Math.floor(n / 9)])) marcas.push([n, marcaEm(n)]);
  return {
    marcas,
    grandes: colcha ? p.retalhos.flatMap((d, r) => (d ? [[r, d]] : [])) : [],
    frouxa: J().vaiSoltar && !p.resultado ? J().vaiSoltar(p) : null,
    vitoria: p.resultado?.tipo === 'vitoria' ? p.resultado : null,
    roda: p.resultado?.tipo === 'velha',
  };
}

// -------------------------------------------------------------- placar

const DESENHO = {
  X: '<path d="M7 17 17 7M9 19 19 9" stroke="{e}"/><path d="M7 9 17 19M9 7 19 17" stroke="{c}"/>',
  O: '<circle cx="13" cy="13" r="5.4" stroke="{e}" stroke-width="4"/><circle cx="13" cy="13" r="5.4" stroke="{c}" stroke-width="3" stroke-dasharray="2.6 .8"/>',
};
const bolacha = (m, cor) => `<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12.4" fill="#ece2cd"/><g fill="none" stroke-width="2.7" stroke-linecap="round">${m ? DESENHO[m].replaceAll('{c}', cor).replaceAll('{e}', cor) : '<path d="M8 8l5 11 5-11" stroke="#c98a1b" stroke-width="3" stroke-dasharray="2.4 3"/>'}</g></svg>`;

function mostrarPlacar(quem = null) {
  const lista = fitas(estado.placar, estado.contra, { X: estado.nomes.X || 'X', O: estado.nomes.O || 'O' });
  const deVelha = estado.contra === 'velha' ? lista.find((f) => f.empates)?.empates : 0;
  // todas as fitas na mesma escala, para o tamanho valer como comparação
  const cm = Math.min(24, ($('fitas').clientWidth - 132 - (deVelha ? 82 : 0)) / Math.max(5, ...lista.map((f) => f.pontos)));
  const salto = [1, 5, 10, 50, 100, 500, 1000].find((s) => s * cm >= 17) ?? 5000;
  $('fitas').replaceChildren(...lista.map((f) => {
    const li = document.createElement('li');
    li.className = `fita${quem === f.id ? ' ganhou' : ''}`;
    const numeros = Array.from({ length: Math.floor(f.pontos / salto) }, (_, i) => `<b style="left:${(i + 1) * salto * cm}px">${(i + 1) * salto}</b>`).join('');
    li.innerHTML = `<span class="nome">${bolacha(f.marca, estado.cores[f.marca])}<b></b></span><span class="metro"><span class="tira" aria-hidden="true" style="--n:${f.pontos};--cm:${cm}px;--traco:${(cm >= 5 ? 1 : salto / 5) * cm}px">${numeros}</span><i aria-hidden="true"></i><strong>${f.pontos}</strong>${f.empates && deVelha ? `<small>${f.empates} de velha</small>` : ''}</span>`;
    li.querySelector('b').textContent = f.nome;
    return li;
  }));
}

// -------------------------------------------------------------- partida

async function novaPartida({ calada: semFala = false } = {}) {
  const minha = ++volta;
  naFila = null;
  estado.partida = J().novaPartida(estado.comeca);
  estado.desfeitos = 0;
  $('outra').hidden = true;
  rotular();
  avisar('Partida nova.');
  palco.vez(null);
  aproximar(null);
  await palco.limpar();
  if (minha !== volta) return;
  if (!semFala) {
    if (estado.jogo !== 'classico') falar(`${estado.jogo}Comeca`);
    else if (estado.contra === 'dupla') falar('duplaComeca');
    else falar(estado.comeca === 'X' ? 'comece' : 'euComeco');
  }
  proximaVez(minha);
}

function proximaVez(minha) {
  const p = estado.partida;
  if (p.resultado) return;
  palco.ativar(estado.jogo === 'colcha' ? J().abertos(p) : null);
  palco.afrouxar(J().vaiSoltar ? J().vaiSoltar(p) : null);
  rotular();
  if (!humana(p.vez)) { vezDela(minha); return; }
  palco.vez(p.vez);
  atriz.olhar(0, 0);
  if (estado.jogo === 'colcha') aproximar(p.ativo);
  if (naFila != null) { const n = naFila; naFila = null; if (J().podeJogar(p, n)) { jogada(n); return; } }
  demorar(minha);
}

let relogio;
function demorar(minha) {
  clearTimeout(relogio);
  relogio = setTimeout(() => {
    if (minha !== volta || estado.partida.resultado || document.hidden) return;
    if (performance.now() - calada > 9000 && estado.contra === 'velha') falar(estado.humor === 'cochilando' ? 'demoraDormindo' : 'demora');
  }, 24000);
}

/** Uma jogada de gente. */
async function jogada(n) {
  const antes = estado.partida;
  if (antes.resultado) return;
  if (!humana(antes.vez)) { naFila = n; return; }
  if (!J().podeJogar(antes, n)) {
    if (marcaEm(n)) { falar('ocupada'); som.dedal(); }
    return;
  }
  palco.acabarJa();
  const minha = ++volta;
  const marca = antes.vez;
  const reparo = J().reparar(antes, n);
  estado.partida = J().jogar(antes, n);
  const c = n % 9;
  atriz.olhar(((c % 3) - 1) * 0.9, 0);
  const costura = bordarLance(antes, n, marca, false);
  const pensa = estado.partida.resultado || humana(estado.partida.vez) ? null : pensarNela();
  await costura;
  if (minha !== volta) return;
  if (estado.partida.resultado) { fim(minha, reparo); return; }
  comentarSua(reparo, marca);
  if (pensa) { await vezDela(minha, pensa); return; }
  if (estado.contra === 'dupla' && Math.random() < 0.3) falar('duplaVez', nomeDe(estado.partida.vez));
  proximaVez(minha);
}

/** Borda na tela o que mudou de `antes` para agora. */
async function bordarLance(antes, n, marca, dela) {
  const p = estado.partida;
  rotular();
  avisar(`${nomeDe(marca)}: ${$('casas').children[n].getAttribute('aria-label').split(':')[0].toLowerCase()}.`);
  som.bordar(marca, dela);
  if (!dela) vibrar(marca === 'X' ? [9, 230, 9] : 12);
  palco.ativar(null);
  const tarefas = [palco.bordar(n, marca, { dela })];
  if (p.soltou != null) { som.desfazer(); tarefas.push(palco.desbordar(p.soltou, { rapido: true })); }
  await Promise.all(tarefas);
  // mesmo que a próxima jogada já tenha começado, o retalho ganho precisa do bordado graúdo
  if (p.tomou && estado.partida.retalhos?.[p.tomou.retalho] === p.tomou.por) { som.bordar(p.tomou.por === 'V' ? 'X' : p.tomou.por, dela); await palco.tomar(p.tomou.retalho, p.tomou.por, { dela }); }
}

let falouDaSua = false;
function comentarSua(r, marca) {
  falouDaSua = false;
  if (estado.contra !== 'velha') return;
  const p = estado.partida;
  let assunto = r ? assuntoDaSua(r) : null;
  if (estado.jogo === 'colcha' && p.tomou) assunto = p.tomou.por === marca ? 'retalhoSeu' : 'retalhoDeNinguem';
  const forte = ['armouDupla', 'passouBatido', 'tapou', 'retalhoSeu', 'retalhoDeNinguem'].includes(assunto);
  if (estado.humor === 'cochilando') { atriz.fazer('espiando', 1500); if (!forte || Math.random() < 0.55) return; }
  if (assunto === 'armouDupla') atriz.fazer('surpresa', 2400);
  else if (assunto === 'tapou') atriz.fazer('desconfiada', 2000);
  else if (assunto === 'passouBatido') atriz.fazer('sorrindo', 2200);
  else if (assunto === 'retalhoSeu') atriz.fazer('contrariada', 2000);
  if (assunto && (forte || Math.random() < 0.5)) { falar(assunto); falouDaSua = true; }
}

/** Ela decide enquanto o seu ponto ainda está sendo dado. */
function pensarNela() {
  const p = estado.partida;
  const tempo = { cochilando: 1250, atenta: 1050, oculos: 950 }[estado.humor];
  return Promise.all([J().pensar(p, estado.humor), espera(tempo)]).then(([casa]) => casa);
}

async function vezDela(minha, pensa = pensarNela()) {
  const antes = estado.partida;
  if (estado.jogo === 'colcha') aproximar(antes.ativo);
  // a agulha dela passeia por uma casa que serve antes de escolher
  const candidatas = [];
  for (let n = 0; n < total(); n++) if (J().podeJogar(antes, n)) candidatas.push(n);
  palco.vez(null);
  palco.pensar(candidatas[Math.floor(Math.random() * candidatas.length)], 'O');
  if (estado.humor !== 'cochilando' && !atriz.cara) atriz.fazer('pensando', 1400);
  const casa = await pensa;
  if (minha !== volta) return;
  const reparo = J().reparar(antes, casa);
  estado.partida = J().jogar(antes, casa);
  const c = casa % 9;
  atriz.olhar(((c % 3) - 1) * 0.9, 0);
  if (humana(estado.partida.vez)) palco.vez(estado.partida.vez);
  await bordarLance(antes, casa, 'O', true);
  if (minha !== volta) return;
  if (estado.partida.resultado) { fim(minha, reparo); return; }
  comentarMinha(reparo);
  proximaVez(minha);
}

function comentarMinha(r) {
  const p = estado.partida;
  let assunto = r ? assuntoDaMinha(r) : 'colchaVez';
  if (estado.jogo === 'colcha' && p.tomou) assunto = p.tomou.por === 'O' ? 'retalhoMeu' : 'retalhoDeNinguem';
  else if (estado.jogo === 'colcha' && p.ativo === null) assunto = 'escolhaLivre';
  const forte = ['euArmoDupla', 'euTapo', 'retalhoMeu', 'escolhaLivre'].includes(assunto);
  if (assunto === 'euArmoDupla' || assunto === 'retalhoMeu') atriz.fazer('orgulhosa', 2400);
  else if (assunto === 'euTapo') atriz.fazer('sorrindo', 1700);
  if (estado.jogo === 'semfim' && r?.soltou && !forte && Math.random() < 0.4) assunto = 'soltou';
  if (estado.humor === 'cochilando' && !forte && Math.random() < 0.7) return;
  if (forte ? !falouDaSua || Math.random() < 0.5 : !falouDaSua && Math.random() < 0.5) falar(assunto);
}

async function fim(minha) {
  const { resultado } = estado.partida;
  clearTimeout(relogio);
  palco.vez(null);
  palco.afrouxar(null);
  aproximar(null);
  estado.placar = pontuar(estado.placar, estado.contra, resultado);
  const quem = resultado.tipo === 'velha' ? 'V' : resultado.marca;
  estado.seguidas = { quem, n: estado.seguidas.quem === quem ? estado.seguidas.n + 1 : 1 };
  estado.comeca = estado.comeca === 'X' ? 'O' : 'X';
  salvar();
  rotular();
  if (resultado.tipo === 'velha') {
    avisar('Pano cheio. Deu velha: o ponto é da Velha.');
    som.velha();
    vibrar([20, 60, 20, 60, 20]);
    const roda = palco.deuVelha();
    await espera(520);
    if (minha !== volta) return;
    atriz.fazer('gargalhada', 0);
    palco.sacudir();
    falar(estado.contra === 'dupla' ? 'duplaVelha' : assuntoDoFim(resultado, estado.humor, estado.seguidas.n));
    mostrarPlacar('V');
    await roda;
  } else {
    avisar(`${nomeDe(resultado.marca)} venceu: três em fila.`);
    som.franzir();
    vibrar([12, 90, 12, 90, 12, 300, 45]);
    if (estado.contra === 'velha') atriz.fazer(resultado.marca === 'O' ? 'orgulhosa' : estado.humor === 'cochilando' ? 'surpresa' : 'contrariada', resultado.marca === 'O' ? 0 : 2600);
    else atriz.fazer('sorrindo', 0);
    await palco.vencer(resultado.linha, resultado.marca);
    if (minha !== volta) return;
    if (estado.contra === 'dupla') falar('duplaGanhou', nomeDe(resultado.marca));
    else falar(assuntoDoFim(resultado, estado.humor, estado.seguidas.n));
    mostrarPlacar(estado.contra === 'velha' && resultado.marca === 'O' ? 'V' : resultado.marca);
  }
  if (minha !== volta) return;
  await espera(350);
  if (minha === volta) { $('outra').hidden = false; }
}

// -------------------------------------------------------------- desfazer

function quantosVoltar() {
  const p = estado.partida;
  if (!p?.lances.length) return 0;
  if (estado.contra === 'dupla') return 1;
  // contra ela, volta até a sua última jogada
  let n = 0;
  for (let i = p.lances.length - 1; i >= 0; i--) { n++; if (p.lances[i].marca === 'X') return n; }
  return 0;
}

async function desfazer() {
  const quantos = quantosVoltar();
  if (!quantos) return;
  const minha = ++volta;
  naFila = null;
  palco.acabarJa();
  const antes = estado.partida;
  if (antes.resultado) {
    estado.placar = pontuar(estado.placar, estado.contra, antes.resultado, -1);
    estado.comeca = antes.comeca;
    estado.seguidas = { quem: '', n: 0 };
    salvar();
    mostrarPlacar();
    $('outra').hidden = true;
  }
  estado.partida = J().desfazer(antes, quantos);
  estado.desfeitos++;
  rotular();
  som.desfazer();
  vibrar(10);
  palco.vez(null);
  atriz.fazer('serena', 400);
  if (estado.contra === 'velha' && (estado.desfeitos === 1 || Math.random() < 0.5)) falar(estado.desfeitos > 3 ? 'desfezMuito' : 'desfez');
  avisar(quantos > 1 ? 'Desfeitas a sua última jogada e a dela.' : 'Última jogada desfeita.');
  if (antes.resultado) await palco.soltarFio();
  if (minha !== volta) return;
  if (estado.jogo === 'colcha' && antes.retalhos.some((d, i) => d !== estado.partida.retalhos[i])) palco.por(situacao());
  else {
    const eram = antes.casas ?? antes.tabuleiro;
    const sao = estado.partida.casas ?? estado.partida.tabuleiro;
    palco.afrouxar(null);
    const tarefas = [];
    antes.lances.slice(-quantos).reverse().forEach(({ casa }) => { if (!sao[casa]) tarefas.push(() => palco.desbordar(casa)); });
    for (const t of tarefas) { await t(); if (minha !== volta) return; }
    sao.forEach((m, n) => { if (m && eram[n] !== m) palco.bordar(n, m); });
  }
  if (minha === volta) proximaVez(minha);
}

// -------------------------------------------------------------- aproximar a colcha em tela estreita

async function aproximar(r) {
  const alvo = estado.jogo === 'colcha' && estreita.matches ? r : null;
  $('afastar').hidden = alvo === null || estado.partida.ativo !== null || !!estado.partida.resultado;
  if (alvo === focado) return;
  focado = alvo;
  await palco.focar(alvo);
  porCasas();
}

// -------------------------------------------------------------- palco

function trocarPalco(novo) {
  const antigo = palco;
  antigo?.acabarJa();
  palco = novo;
  if (JOGOS[estado.jogo].tabuleiro !== 'classico') palco.montar(JOGOS[estado.jogo].tabuleiro);
  if (estado.partida) {
    palco.por(situacao());
    palco.ativar(estado.jogo === 'colcha' && !estado.partida.resultado ? J().abertos(estado.partida) : null);
    palco.vez(!estado.partida.resultado && humana(estado.partida.vez) ? estado.partida.vez : null);
  }
  palco.retratar(atriz.grafico(), true);
  porCasas();
  antigo?.fechar();
}

const lugares = {
  pano: $('lugar-pano'), velha: $('lugar-velha'), fim: $('fim-da-cesta'),
  linhas: () => [...$('linhas').querySelectorAll('i')].map((i) => i.getBoundingClientRect()),
};

async function abrir3D() {
  if (pedido.has('plano')) return;
  try {
    const teste = document.createElement('canvas').getContext('webgl2');
    if (!teste) return;
    teste.getExtension('WEBGL_lose_context')?.loseContext();
    const { Palco } = await import('./cena/palco.js');
    // aba aberta em segundo plano não desenha: espera ela aparecer
    if (document.hidden) await new Promise((r) => { document.addEventListener('visibilitychange', r, { once: true }); });
    const novo = new Palco({
      canvas: $('cena'), lugares, cores: estado.cores, todasAsCores: LINHAS, calmo, forcar: pedido.has('3d'),
      aoDesistir: () => { document.body.classList.remove('em-3d'); trocarPalco(new Plano({ caixa: $('plano'), lugares, cores: estado.cores, calmo })); },
    });
    $('cena').addEventListener('webglcontextlost', (e) => { e.preventDefault(); novo.aoDesistir(); }, { once: true });
    novo.retratar(atriz.grafico(), true);
    await novo.preparar();
    trocarPalco(novo);
    document.body.classList.add('em-3d');
  } catch (e) {
    console.warn('Sem 3D neste aparelho; seguimos no bordado plano.', e);
  }
}

// -------------------------------------------------------------- mãos: toque, ponteiro, teclado

const casaDe = (e) => { const b = e.target.closest?.('#casas button'); return b ? +b.dataset.n : null; };
const livreParaMim = (n) => n != null && humana(estado.partida.vez) && J().podeJogar(estado.partida, n);

$('casas').addEventListener('click', (e) => {
  const n = casaDe(e);
  if (n == null) return;
  mover(n, false);
  // colcha no celular, escolha livre: o primeiro toque aproxima o retalho
  if (estado.jogo === 'colcha' && estreita.matches && focado === null && !estado.partida.resultado && humana(estado.partida.vez) && !estado.partida.retalhos[Math.floor(n / 9)]) {
    aproximar(Math.floor(n / 9));
    return;
  }
  jogada(n);
});
const riscar = (n) => (livreParaMim(n) ? palco.riscar(n, estado.partida.vez) : palco.riscar(null));
$('casas').addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') riscar(casaDe(e)); });
$('casas').addEventListener('pointerleave', () => palco.riscar(null));
$('casas').addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) riscar(casaDe(e)); });
$('casas').addEventListener('focusout', () => palco.riscar(null));
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') palco.ponteiro(e.clientX, e.clientY); }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => palco.ponteiro(null));

function mover(n, focar = true) {
  const bs = $('casas').children;
  if (bs[foco]) bs[foco].tabIndex = -1;
  foco = n;
  bs[n].tabIndex = 0;
  if (focar) bs[n].focus();
}

const PASSOS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', (e) => {
  if (e.target.matches?.('input[type="text"]') || e.altKey) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); desfazer(); return; }
  if (e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') { cesta(false); return; }
  if (/^[1-9]$/.test(e.key)) {
    const r = estado.jogo === 'colcha' ? (estado.partida.ativo ?? Math.floor(foco / 9)) * 9 : 0;
    mover(r + +e.key - 1);
    jogada(r + +e.key - 1);
    return;
  }
  const passo = PASSOS[e.key];
  if (!passo || !e.target.closest?.('#casas')) return;
  e.preventDefault();
  // na colcha as linhas atravessam os retalhos
  const lado = estado.jogo === 'colcha' ? 9 : 3;
  const xy = lado === 9
    ? [(Math.floor(foco / 9) % 3) * 3 + (foco % 9) % 3, Math.floor(foco / 27) * 3 + Math.floor((foco % 9) / 3)]
    : [foco % 3, Math.floor(foco / 3)];
  const x = Math.min(lado - 1, Math.max(0, xy[0] + passo[0]));
  const y = Math.min(lado - 1, Math.max(0, xy[1] + passo[1]));
  mover(lado === 9 ? (Math.floor(y / 3) * 3 + Math.floor(x / 3)) * 9 + (y % 3) * 3 + (x % 3) : y * 3 + x);
});

// -------------------------------------------------------------- cesta e botões

function cesta(abre) {
  const c = $('cesta');
  if (abre === c.classList.contains('aberta')) return;
  c.classList.toggle('aberta', abre);
  $('abrir-cesta').setAttribute('aria-expanded', String(abre));
  som.dedal();
  if (abre) c.querySelector('input:checked')?.focus({ preventScroll: true }); else $('abrir-cesta').focus({ preventScroll: true });
}

function escolherLinha(cor, marca = 'X') {
  const outra = marca === 'X' ? 'O' : 'X';
  if (estado.cores[marca] === cor) return;
  if (estado.cores[outra] === cor) { estado.cores[outra] = estado.cores[marca]; palco.linhaDe(outra, estado.cores[outra]); }
  estado.cores[marca] = cor;
  palco.linhaDe(marca, cor);
  mostrarLinhas();
  mostrarPlacar();
  salvar();
  som.dedal();
  if (estado.contra === 'velha' && Math.random() < 0.7) falar('linhaNova');
}

function mostrarLinhas() {
  $('linhas').querySelectorAll('input').forEach((i) => { i.checked = i.value === estado.cores.X; });
}

function mostrarAjustes() {
  const contra = estado.contra === 'dupla' ? 'dupla' : estado.humor;
  document.querySelectorAll('input[name="jogo"]').forEach((i) => { i.checked = i.value === estado.jogo; });
  document.querySelectorAll('input[name="contra"]').forEach((i) => { i.checked = i.value === contra; });
  document.body.classList.toggle('dupla', estado.contra === 'dupla');
  $('f-nomes').hidden = estado.contra !== 'dupla';
  $('t-linha').textContent = estado.contra === 'velha' ? 'Sua linha' : 'Linha do X';
  $('dica').textContent = J().dica;
  $('nome-x').value = estado.nomes.X;
  $('nome-o').value = estado.nomes.O;
  $('som').checked = estado.som;
  mostrarLinhas();
}

$('linhas').innerHTML = LINHAS.map((l) => `<label class="retros" style="--cor:${l.cor}" title="Linha ${l.nome}"><input type="radio" name="linha" value="${l.cor}" aria-label="Linha ${l.nome}"><i></i></label>`).join('');
$('cesta').addEventListener('change', async ({ target: t }) => {
  if (t.name === 'linha') { escolherLinha(t.value); return; }
  if (t.id === 'som') { estado.som = t.checked; som.ligar(t.checked); salvar(); return; }
  if (t.id === 'nome-x' || t.id === 'nome-o') { estado.nomes[t.id === 'nome-x' ? 'X' : 'O'] = t.value.trim().slice(0, 14); salvar(); mostrarPlacar(); rotular(); return; }
  if (t.name !== 'jogo' && t.name !== 'contra') return;
  som.dedal();
  const era = estado.contra;
  if (t.name === 'jogo') estado.jogo = t.value;
  else if (t.value === 'dupla') estado.contra = 'dupla';
  else { estado.contra = 'velha'; estado.humor = t.value; atriz.comHumor(estado.humor); }
  estado.seguidas = { quem: '', n: 0 };
  salvar();
  mostrarAjustes();
  palco.redimensionar();
  porCasas();
  if (t.name === 'contra' && era === estado.contra) { // ela muda de humor no meio da partida, sem recomeçar
    falar({ cochilando: 'ficouCochilando', atenta: 'ficouAtenta', oculos: 'ficouOculos' }[estado.humor]);
    return;
  }
  estado.comeca = 'X';
  mostrarPlacar();
  if (t.name === 'jogo') { volta++; estado.partida = J().novaPartida('X'); focado = null; criarCasas(); palco.montar(J().tabuleiro); porCasas(); }
  novaPartida();
});
$('abrir-cesta').addEventListener('click', () => cesta(true));
$('fechar-cesta').addEventListener('click', () => cesta(false));
document.addEventListener('pointerdown', (e) => { if ($('cesta').classList.contains('aberta') && !e.target.closest('#cesta, #abrir-cesta')) cesta(false); });
$('desfazer').addEventListener('click', desfazer);
$('nova').addEventListener('click', () => { som.xicara(); novaPartida(); });
$('outra').addEventListener('click', () => { som.xicara(); novaPartida(); mover(foco); });
$('afastar').addEventListener('click', () => aproximar(null));

let ajuste;
addEventListener('resize', () => { cancelAnimationFrame(ajuste); ajuste = requestAnimationFrame(() => { palco.redimensionar(); porCasas(); mostrarPlacar(); }); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) palco.acordar?.(600); });

// -------------------------------------------------------------- começar

som.ligar(estado.som);
estado.partida = J().novaPartida('X');
criarCasas();
trocarPalco(new Plano({ caixa: $('plano'), lugares, cores: estado.cores, calmo }));
mostrarAjustes();
mostrarPlacar();
porCasas();
novaPartida({ calada: estado.jogo === 'classico' && estado.contra === 'velha' });
if (estado.humor === 'cochilando' && estado.contra === 'velha') falar('ficouCochilando');
// para quem abre o console: jogoDaVelha.jogar(4)
window.jogoDaVelha = { estado, jogar: jogada, get palco() { return palco; } };
abrir3D();
document.fonts?.ready.then(() => { palco.redimensionar(); porCasas(); mostrarPlacar(); });
