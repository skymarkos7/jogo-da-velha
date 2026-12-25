// Sons da costura, sintetizados: linha correndo no tecido, a agulha furando o pano esticado
// (que soa como um tamborzinho), dedal, xícara e um relógio longe. Nada toca antes de um toque seu.

let ctx; let saida; let ruido;
let ligado = true;
let ultimo = 0;

function abrir() {
  if (!ligado) return null;
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
    saida = ctx.createGain();
    saida.gain.value = 0.5;
    saida.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  ultimo = ctx.currentTime;
  return ctx;
}

function sopro({ de, ate, q, forca, dur, atraso = 0, dentes = 0 }) {
  const t = ctx.currentTime + atraso;
  const f = ctx.createBufferSource();
  f.buffer = ruido;
  f.loop = true;
  f.playbackRate.value = 0.8 + Math.random() * 0.4;
  const b = ctx.createBiquadFilter();
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(de, t);
  b.frequency.exponentialRampToValueAtTime(ate, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(forca, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let fim = g;
  if (dentes) { // a linha raspa fio por fio da trama
    const v = ctx.createGain();
    v.gain.value = 0.55;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(dentes, t);
    o.frequency.linearRampToValueAtTime(dentes * 1.7, t + dur);
    const og = ctx.createGain();
    og.gain.value = 0.45;
    o.connect(og).connect(v.gain);
    o.start(t); o.stop(t + dur);
    g.connect(v);
    fim = v;
  }
  f.connect(b).connect(g);
  fim.connect(saida);
  f.start(t); f.stop(t + dur + 0.02);
}

function nota({ de, ate = de, forca, dur, atraso = 0, tipo = 'sine' }) {
  const t = ctx.currentTime + atraso;
  const o = ctx.createOscillator();
  o.type = tipo;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(forca, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(saida);
  o.start(t); o.stop(t + dur + 0.02);
}

const furo = (atraso = 0, forca = 1) => { nota({ de: 190, ate: 78, forca: 0.34 * forca, dur: 0.11, atraso }); sopro({ de: 2600, ate: 1500, q: 1.2, forca: 0.09 * forca, dur: 0.03, atraso }); };
const puxa = (atraso, dur, forca = 1) => sopro({ de: 1500, ate: 3900, q: 0.9, forca: 0.13 * forca, dur, atraso, dentes: 62 });

export const som = {
  ligar(v) { ligado = v; if (ctx) saida.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.04); if (v && ctx) abrir(); },
  bordar(marca, lento = false) {
    if (!abrir()) return;
    const k = lento ? 1.27 : 1;
    if (marca === 'X') { furo(0); puxa(0.05 * k, 0.24 * k); furo(0.31 * k, 0.8); puxa(0.36 * k, 0.26 * k); } else { for (let i = 0; i < 10; i++) furo(i * 0.062 * k, 0.32 + (i % 2) * 0.12); puxa(0.05, 0.6 * k, 0.6); }
  },
  desfazer() { if (abrir()) sopro({ de: 3600, ate: 1300, q: 0.9, forca: 0.13, dur: 0.36, dentes: 90 }); },
  franzir() { if (!abrir()) return; for (let i = 0; i < 7; i++) furo(i * 0.095, 0.4); puxa(0.72, 0.5, 1.5); nota({ de: 120, ate: 210, forca: 0.06, dur: 0.45, atraso: 0.74, tipo: 'triangle' }); },
  velha() { if (!abrir()) return; for (let i = 0; i < 15; i++) furo(i * 0.08, 0.3); [0, 0.17, 0.34].forEach((t, i) => nota({ de: 520 - i * 60, ate: 430 - i * 60, forca: 0.05, dur: 0.12, atraso: 1.2 + t, tipo: 'triangle' })); },
  dedal() { if (!abrir()) return; nota({ de: 2350, forca: 0.05, dur: 0.12 }); nota({ de: 3710, forca: 0.03, dur: 0.08 }); },
  xicara() { if (!abrir()) return; [[2890, 0.05, 0.7], [4650, 0.03, 0.45], [6830, 0.014, 0.3]].forEach(([de, forca, dur]) => nota({ de, forca, dur })); },
};

// o relógio da sala: só enquanto alguém está jogando
setInterval(() => {
  if (!ctx || !ligado || document.hidden || ctx.currentTime - ultimo > 45) return;
  const antes = ultimo;
  nota({ de: Date.now() % 2000 < 1000 ? 1250 : 980, ate: 700, forca: 0.011, dur: 0.035 });
  ultimo = antes;
}, 1000);

/** Vibração curta, para quem borda no celular. */
export function vibrar(padrao) { try { if (ligado) navigator.vibrate?.(padrao); } catch { /* sem vibração */ } }
