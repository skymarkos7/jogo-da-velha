// A Velha pensa na colcha fora da página, para o bordado não engasgar.
import { pensar } from './colcha.js';

self.onmessage = ({ data }) => self.postMessage({ id: data.id, casa: pensar(data.partida, data.humor, { tempo: data.tempo }) });
