// Shapes of the new rides, all drawn for this game: a skateboard, a bicycle, an electric scooter, an open electric sports car and a hoverbike. They face +z.
import * as THREE from 'three/webgpu';
import { Shape } from './look.ts';
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
/** a tube from one point to another */
export const tube = (s: Shape, a: [number, number, number], b: [number, number, number], r: number, c: number, seg = 7) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), M = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)); return s.add(new THREE.CylinderGeometry(r, r, d.length(), seg), c, M);
};
const wheel = (s: Shape, x: number, y: number, z: number, r: number, fat: number, tyre = 0x1f1f22, hub = 0xb9bec2, seg = 22) => s.add(new THREE.TorusGeometry(r - fat, fat, 7, seg).rotateY(Math.PI / 2), tyre, at(x, y, z)).add(new THREE.CylinderGeometry(fat * 1.2, fat * 1.2, fat * 2, 9).rotateZ(1.5708), hub, at(x, y, z));

export function boardShape() {
  const s = new Shape(), deck = new THREE.BoxGeometry(0.215, 0.016, 0.82, 4, 1, 16), P = deck.attributes.position;
  for (let i = 0; i < P.count; i++) { const z = P.getZ(i), e = Math.max(0, Math.abs(z) - 0.27); P.setY(i, P.getY(i) + e * e * 3.6 + 0.012 * (P.getX(i) / 0.1075) ** 2); if (e > 0.06) P.setX(i, P.getX(i) * Math.sqrt(Math.max(0.12, 1 - ((e - 0.06) / 0.085) ** 2))); } deck.computeVertexNormals();
  const top = deck.clone().translate(0, 0.004, 0).scale(0.985, 1, 0.992); s.add(deck, 0xe4572e, at(0, 0.115, 0)).add(top, 0x26282d, at(0, 0.1195, 0));
  s.box(0.2, 0.004, 0.05, 0, 0.1, 0.06, 0xffc22e).box(0.2, 0.004, 0.05, 0, 0.1, -0.06, 0x2f7fc1);
  for (const z of [-0.23, 0.23]) { s.box(0.06, 0.03, 0.08, 0, 0.077, z, 0xc9ced2).add(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 7).rotateZ(1.5708), 0xc9ced2, at(0, 0.045, z)); for (const x of [-0.095, 0.095]) s.add(new THREE.CylinderGeometry(0.036, 0.036, 0.042, 12).rotateZ(1.5708), 0xfff3dc, at(x, 0.036, z)).add(new THREE.CylinderGeometry(0.014, 0.014, 0.045, 7).rotateZ(1.5708), 0x2aa39a, at(x, 0.036, z)); }
  return s.build();
}
export function cycleShape() {
  const s = new Shape(), F = 0x2aa39a, D = 0x2b2522, C = 0xc9ced2; for (const z of [-0.52, 0.54]) { wheel(s, 0, 0.335, z, 0.335, 0.021); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI; tube(s, [0, 0.335 + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3], [0, 0.335 - Math.sin(a) * 0.3, z - Math.cos(a) * 0.3], 0.0028, C, 4); } }
  const crank: [number, number, number] = [0, 0.3, -0.06], seat: [number, number, number] = [0, 0.8, -0.24], head: [number, number, number] = [0, 0.82, 0.36], low: [number, number, number] = [0, 0.68, 0.4];
  tube(s, crank, seat, 0.017, F); tube(s, seat, head, 0.017, F); tube(s, crank, low, 0.02, F); tube(s, head, low, 0.021, F); for (const x of [-0.045, 0.045]) { tube(s, [x, 0.335, -0.52], [0, 0.3, -0.06], 0.01, F); tube(s, [x, 0.335, -0.52], [0, 0.78, -0.235], 0.009, F); tube(s, [x, 0.335, 0.54], [x * 0.7, 0.7, 0.4], 0.012, F); }
  tube(s, seat, [0, 0.9, -0.27], 0.013, C); s.add(new THREE.CapsuleGeometry(0.052, 0.15, 3, 8).rotateX(1.5708).scale(1.15, 0.5, 1), D, at(0, 0.93, -0.27)); tube(s, head, [0, 0.98, 0.33], 0.014, C); tube(s, [-0.27, 1.0, 0.27], [0, 0.98, 0.35], 0.011, D); tube(s, [0.27, 1.0, 0.27], [0, 0.98, 0.35], 0.011, D);
  s.add(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 16).rotateZ(1.5708), C, at(-0.035, 0.3, -0.06)); s.box(0.06, 0.03, 0.02, 0, 0.62, 0.52, 0xfff3c0).box(0.05, 0.03, 0.02, 0, 0.78, -0.31, 0xd2402f); for (const y of [0.29, 0.38]) tube(s, [-0.035, y, -0.06], [-0.035, 0.335 + (y - 0.335) * 0.5, -0.52], 0.004, D, 4);
  // a wire basket in front, as on so many Indian cycles
  s.box(0.28, 0.012, 0.2, 0, 0.8, 0.56, D); for (const y of [0.87, 0.95]) { s.box(0.3, 0.01, 0.01, 0, y, 0.66, D).box(0.3, 0.01, 0.01, 0, y, 0.46, D).box(0.01, 0.01, 0.2, 0.145, y, 0.56, D).box(0.01, 0.01, 0.2, -0.145, y, 0.56, D); } for (const x of [-0.145, -0.05, 0.05, 0.145]) for (const z of [0.46, 0.66]) s.box(0.008, 0.16, 0.008, x, 0.8, z, D);
  return s.build();
}
export function scootShape() {
  const s = new Shape(), D = 0x2a2f3a, G = 0x7ff0c8; wheel(s, 0, 0.11, 0.48, 0.11, 0.03, 0x1b1c1f, 0x8a9096, 16); wheel(s, 0, 0.11, -0.46, 0.11, 0.03, 0x1b1c1f, 0x8a9096, 16);
  s.box(0.17, 0.05, 0.72, 0, 0.12, -0.06, D).box(0.15, 0.008, 0.64, 0, 0.17, -0.06, 0x16181c).box(0.012, 0.02, 0.62, 0.09, 0.135, -0.06, G).box(0.012, 0.02, 0.62, -0.09, 0.135, -0.06, G).box(0.12, 0.025, 0.2, 0, 0.225, -0.46, D).box(0.06, 0.03, 0.02, 0, 0.2, -0.57, 0xff4a3a);
  tube(s, [0, 0.15, 0.28], [0, 0.26, 0.42], 0.03, D); tube(s, [0, 0.13, 0.48], [0, 1.08, 0.33], 0.024, D); tube(s, [-0.24, 1.09, 0.3], [0.24, 1.09, 0.3], 0.014, 0x16181c); s.box(0.09, 0.03, 0.06, 0, 1.09, 0.31, 0x16181c).box(0.06, 0.006, 0.04, 0, 1.121, 0.31, G).ball(0.03, 0, 1.0, 0.375, 0xfff3c0).box(0.13, 0.02, 0.2, 0, 0.23, 0.49, D);
  return s.build();
}
/** an open two-seater: low nose, round shoulders, no engine to hear */
export function carShape() {
  const s = new Shape(), R = 0xd8322a, D = 0x17191d, L = 0xfff3d6;
  // the body is one skin laid over ribs: [z, half width, sill height, shoulder height, deck height]
  const ribs = [[2.12, 0.55, 0.3, 0.42, 0.46], [1.95, 0.8, 0.22, 0.5, 0.56], [1.45, 0.94, 0.2, 0.64, 0.7], [0.85, 0.93, 0.2, 0.68, 0.79], [0.62, 0.92, 0.2, 0.7, 0.82], [-0.75, 0.94, 0.2, 0.74, 0.82], [-1.2, 0.98, 0.21, 0.78, 0.87], [-1.75, 0.95, 0.25, 0.76, 0.84], [-2.08, 0.8, 0.34, 0.68, 0.74]];
  const v: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => v.push(...a, ...c, ...b, ...a, ...d, ...c);
  const line = ([z, w, y0, y1, y2]: number[]) => [[w * 0.86, y0, z], [w, y0 + 0.12, z], [w, y1 - 0.06, z], [w * 0.9, y1 + 0.02, z], [w * 0.55, y2, z], [0, y2 + 0.015, z]];
  for (let i = 0; i < ribs.length - 1; i++) { const a = line(ribs[i]), b = line(ribs[i + 1]), open = i === 4; for (let j = 0; j < 5; j++) { if (open && j > 2) continue; quad(a[j], a[j + 1], b[j + 1], b[j]); const m = (p: number[]) => [-p[0], p[1], p[2]]; quad(m(b[j]), m(b[j + 1]), m(a[j + 1]), m(a[j])); } }
  for (const [e, turn] of [[line(ribs[0]), 1], [line(ribs[ribs.length - 1]), -1]] as [number[][], number][]) for (let j = 0; j < 5; j++) { const m = (p: number[]) => [-p[0], p[1], p[2]]; turn > 0 ? quad(e[j + 1], e[j], m(e[j]), m(e[j + 1])) : quad(e[j], e[j + 1], m(e[j + 1]), m(e[j])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); s.add(g, R);
  s.box(1.72, 0.1, 3.7, 0, 0.17, 0, D).box(1.6, 0.06, 1.34, 0, 0.3, -0.06, 0x2b2420); for (const x of [-0.8, 0.8]) s.box(0.07, 0.4, 1.36, x, 0.34, -0.06, 0x3a302a); s.box(1.62, 0.34, 0.12, 0, 0.5, 0.62, D).box(0.24, 0.24, 1.0, 0, 0.32, -0.1, D);
  for (const x of [-0.4, 0.4]) { s.add(new THREE.BoxGeometry(0.5, 0.14, 0.52), 0xb98a5a, at(x, 0.42, -0.22)).add(new THREE.BoxGeometry(0.48, 0.62, 0.13).rotateX(-0.22), 0xb98a5a, at(x, 0.7, -0.56)).add(new THREE.BoxGeometry(0.26, 0.17, 0.1).rotateX(-0.2), 0xa67a4c, at(x, 1.06, -0.65)).add(new THREE.CapsuleGeometry(0.16, 0.5, 3, 8).rotateX(1.5708).scale(1, 0.7, 1), R, at(x, 0.85, -1.08)); }
  s.add(new THREE.TorusGeometry(0.16, 0.018, 6, 18).rotateX(-0.35), D, at(0.4, 0.86, 0.33)); s.box(0.34, 0.16, 0.03, 0, 0.84, 0.54, 0x3fc7d8);   // the screen in the middle
  for (const x of [-0.78, 0.78]) tube(s, [x, 0.8, 0.66], [x * 0.88, 1.16, 0.3], 0.02, D, 5); tube(s, [-0.686, 1.16, 0.3], [0.686, 1.16, 0.3], 0.018, D, 5);
  s.add(new THREE.BoxGeometry(1.5, 0.02, 0.05), 0xff4034, at(0, 0.7, -2.0)); for (const x of [-0.6, 0.6]) s.add(new THREE.BoxGeometry(0.36, 0.045, 0.1).rotateY(x > 0 ? 0.5 : -0.5), L, at(x * 1.02, 0.53, 1.98)); s.box(1.1, 0.07, 0.06, 0, 0.27, 2.08, D);
  for (const x of [-0.92, 0.92]) for (const z of [1.32, -1.32]) { s.add(new THREE.CylinderGeometry(0.41, 0.41, 0.16, 24).rotateZ(1.5708), D, at(Math.sign(x) * 0.905, 0.36, z)); s.add(new THREE.CylinderGeometry(0.345, 0.345, 0.24, 22).rotateZ(1.5708), 0x17171a, at(x, 0.345, z)); const o = Math.sign(x) * 0.125; s.add(new THREE.CylinderGeometry(0.235, 0.235, 0.02, 18).rotateZ(1.5708), 0xc9ced2, at(x + o, 0.345, z)); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; s.add(new THREE.BoxGeometry(0.02, 0.19, 0.05).translate(0, 0.12, 0).rotateX(a), 0x3a3d42, at(x + o * 1.1, 0.345, z)); } }
  for (const x of [-1, 1]) s.box(0.16, 0.09, 0.1, x * 1.0, 0.82, 0.5, R);
  return s.build();
}
/** no wheels: four soft discs hold it half a metre up */
export function hoverShape() {
  const s = new Shape(), W = 0xf1efe8, D = 0x23262d, C = 0x59e0ff, O = 0xff8a2a;
  s.add(new THREE.CapsuleGeometry(0.2, 1.05, 5, 12).rotateX(1.5708).scale(1, 0.85, 1), W, at(0, 0.72, 0.1)).add(new THREE.ConeGeometry(0.18, 0.55, 12).rotateX(1.5708).scale(1, 0.8, 1), O, at(0, 0.71, 1.06)).add(new THREE.CapsuleGeometry(0.13, 0.55, 4, 10).rotateX(1.5708).scale(1.1, 0.55, 1), D, at(0, 0.9, -0.34)).box(0.26, 0.2, 0.9, 0, 0.45, 0.02, D).box(0.02, 0.05, 1.0, 0.196, 0.68, 0.1, C).box(0.02, 0.05, 1.0, -0.196, 0.68, 0.1, C);
  for (const z of [0.8, -0.72]) for (const x of [-0.42, 0.42]) { s.add(new THREE.CylinderGeometry(0.27, 0.23, 0.1, 20), D, at(x, 0.52, z)).add(new THREE.TorusGeometry(0.27, 0.035, 7, 22).rotateX(1.5708), W, at(x, 0.54, z)).add(new THREE.CylinderGeometry(0.2, 0.2, 0.015, 18), C, at(x, 0.463, z)).add(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 18), C, at(x, 0.576, z)); tube(s, [x * 0.35, 0.62, z * 0.7], [x * 0.8, 0.55, z], 0.045, D); }
  tube(s, [-0.33, 1.05, 0.34], [0, 0.98, 0.46], 0.02, D); tube(s, [0.33, 1.05, 0.34], [0, 0.98, 0.46], 0.02, D); tube(s, [0, 0.8, 0.52], [0, 0.98, 0.46], 0.035, D); s.box(0.2, 0.14, 0.03, 0, 0.99, 0.5, C).add(new THREE.BoxGeometry(0.36, 0.03, 0.05), 0xfff6d8, at(0, 0.78, 1.0)).box(0.3, 0.05, 0.04, 0, 0.78, -0.66, 0xff4034).add(new THREE.BoxGeometry(0.05, 0.34, 0.42).rotateX(-0.5), O, at(0, 1.0, -0.78));
  for (const x of [-0.24, 0.24]) s.box(0.16, 0.03, 0.2, x, 0.5, 0.02, 0x8a9096);
  return s.build();
}
