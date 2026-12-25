// A atuação da Velha: que cara ela faz e por quanto tempo, para onde olha, quando pisca.
// Só decide o gráfico; quem borda na tela é o palco.

import { compor } from './retrato.js';

export class Atriz {
  constructor(mostrar, { calmo = false } = {}) {
    this.mostrar = mostrar;
    this.calmo = calmo;
    this.humor = 'atenta';
    this.cara = null;
    this.olhos = [0, 0];
    this.piscando = false;
    this.volta = 0;
    this.#respirar();
  }

  get base() { return this.humor === 'cochilando' ? 'cochilando' : 'serena'; }

  grafico() { return compor(this.cara ?? this.base, { olhar: this.olhos, oculos: this.humor === 'oculos', piscando: this.piscando }); }

  #pinta() { this.mostrar(this.grafico()); }

  /** Faz uma cara e volta ao normal depois de `ms` (0 = fica). */
  fazer(cara, ms = 2200) {
    clearTimeout(this.volta);
    clearInterval(this.riso);
    this.cara = cara;
    this.piscando = false;
    this.#pinta();
    if (cara === 'gargalhada' && !this.calmo) {
      let n = 0;
      this.riso = setInterval(() => { this.cara = n++ % 2 ? 'gargalhada' : 'gargalhada2'; this.#pinta(); if (n > 7) { clearInterval(this.riso); this.cara = 'orgulhosa'; this.#pinta(); } }, 210);
    }
    if (ms) this.volta = setTimeout(() => { clearInterval(this.riso); this.cara = null; this.#pinta(); }, ms);
  }

  olhar(x, y) {
    const antes = this.olhos;
    this.olhos = [x, y];
    if (Math.round(antes[0] * 1.6) !== Math.round(x * 1.6)) this.#pinta();
  }

  comHumor(h) { this.humor = h; this.cara = null; this.#pinta(); }

  // piscar, e o sono subindo e descendo
  #respirar() {
    if (this.calmo) return;
    const proximo = () => {
      const dorme = this.humor === 'cochilando';
      setTimeout(() => {
        if (document.hidden) { proximo(); return; }
        if (dorme && (this.cara === null || this.cara === 'cochilando2')) {
          this.cara = this.cara ? null : 'cochilando2';
          this.#pinta();
        } else if (!dorme && !this.piscando) {
          this.piscando = true;
          this.#pinta();
          setTimeout(() => { this.piscando = false; this.#pinta(); }, 300);
        }
        proximo();
      }, dorme ? 1700 : 2600 + Math.random() * 3600);
    };
    proximo();
  }
}
