// O bastidor: aro de madeira partido, apertado por um parafuso de latão. O mesmo molde serve para
// o pano do jogo e para o retrato da Velha.

import { CylinderGeometry, BoxGeometry, Group, LatheGeometry, Mesh, Vector2 } from '../../vendor/three.js';
import { material } from './base.js';

export const latao = () => material({ color: '#c8963f', metalness: 1, roughness: 0.34, envMapIntensity: 1.5 }, { chave: 'metal' });
export const aco = () => material({ color: '#dfe4e8', metalness: 1, roughness: 0.2, envMapIntensity: 1.7 }, { chave: 'metal' });

/** raio interno, largura e altura do aro; angulo de onde fica o parafuso (0 = direita, anti-horário visto de cima). */
export function aro({ raio, largura, alto, base, madeira, angulo = Math.PI * 0.28, voltas = 7 }) {
  const g = new Group();
  const fenda = 0.34 * (largura / 0.3) / raio;
  const perfil = [];
  const q = Math.min(largura, alto) * 0.32; // quina arredondada
  const canto = (cx, cy, a0) => {
    for (let i = 0; i <= 5; i++) {
      const a = a0 + (i / 5) * Math.PI / 2;
      perfil.push(new Vector2(cx + Math.cos(a) * q, cy + Math.sin(a) * q));
    }
  };
  const r0 = raio; const r1 = raio + largura; const y0 = base; const y1 = base + alto;
  perfil.push(new Vector2(r0, y0));
  perfil.push(new Vector2(r1 - q, y0));
  canto(r1 - q, y0 + q, -Math.PI / 2);
  canto(r1 - q, y1 - q, 0);
  canto(r0 + q, y1 - q, Math.PI / 2);
  perfil.push(new Vector2(r0, y0));
  const torno = new LatheGeometry(perfil, 168, Math.PI / 2 + angulo + fenda / 2, Math.PI * 2 - fenda);
  const uv = torno.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * voltas, uv.getY(i) * 0.9);
  const corpo = new Mesh(torno, material({ map: madeira, roughness: 0.5, envMapIntensity: 0.9 }, { chave: 'madeira' }));
  corpo.castShadow = corpo.receiveShadow = true;
  g.add(corpo);

  // ferragem: duas orelhas, parafuso e porca serrilhada
  const f = new Group();
  const k = largura / 0.3;
  const metal = latao();
  const peca = (geo, x, y, z, giro) => {
    const m = new Mesh(geo, metal);
    m.position.set(x, y, z);
    if (giro) m.rotation.x = Math.PI / 2;
    m.castShadow = m.receiveShadow = true;
    f.add(m);
  };
  const orelha = new BoxGeometry(0.5 * k, 0.36 * k, 0.055 * k);
  peca(orelha, raio + largura * 0.95, base + alto * 0.5, 0.15 * k);
  peca(orelha, raio + largura * 0.95, base + alto * 0.5, -0.15 * k);
  const x = raio + largura + 0.2 * k;
  peca(new CylinderGeometry(0.052 * k, 0.052 * k, 1.05 * k, 14), x, base + alto * 0.5, -0.12 * k, true);
  peca(new CylinderGeometry(0.15 * k, 0.15 * k, 0.24 * k, 18), x, base + alto * 0.5, -0.46 * k, true);
  peca(new CylinderGeometry(0.105 * k, 0.105 * k, 0.1 * k, 18), x, base + alto * 0.5, 0.26 * k, true);
  f.rotation.y = angulo;
  g.add(f);
  return g;
}
