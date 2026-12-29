// Sky, sun, haze and drifting clouds. A cloud with a flat dark base marks the top of rising air, as real pilots read it.
import * as THREE from 'three/webgpu';
import { hazeNode, look, skyColor, SUN, t } from './look.ts';
import { makeRng } from '../core/land.ts';
import type { Thermal } from '../game/air.ts';
import type { Now } from '../game/weather.ts';
import type { Storm } from '../game/storm.ts';

/** what each kind of day does to the light: grey cloud, haze, wet ground, sunlight left, light from the sky */
const DAY = { clear: [0, 1, 0, 1, 1], cloudy: [0.72, 1.7, 0, 0.42, 1.2], mist: [0.5, 9, 0.2, 0.5, 1.15], rain: [1, 4.5, 1, 0.16, 1.2], snow: [0.9, 6, 0, 0.3, 1.25], storm: [0.16, 1.4, 0, 0.85, 1.1] } as const;
const LIGHT = { morning: [0.74, 0.3, 0.42, 0xffd9a8, 2.9, 0.42], day: [-0.62, 0.5, 0.42, 0xffe2b4, 3.5, 0], evening: [-0.84, 0.21, 0.34, 0xffb56e, 3.0, 1], night: [-0.4, 0.62, 0.5, 0x8fa6ff, 3.5, 0] } as const;

export class Sky {
  private air: THREE.HemisphereLight; readonly fall: THREE.Mesh; now: Now = { season: 'autumn', kind: 'clear', hour: 'day', lift: 1 };
  /** how bright the made-up stars are: low while the real ones are being joined */ readonly faint = t.uniform(1);
  readonly sun: THREE.DirectionalLight; private dome: THREE.Mesh; readonly clouds: THREE.Mesh; private snap = new THREE.Vector3(); private lit = [3.5, 1.55];
  constructor(scene: THREE.Scene, thermals: Thermal[], shadow: number, puffs: number, low = 0) {   // low: the land's height at places outside Bir
    scene.fogNode = hazeNode(!!low);
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false } as any), dir = t.positionGeometry.normalize();
    const s = t.dot(dir, look.sun), streak = t.sin(dir.x.div(dir.y.add(0.16)).mul(3.1).add(t.sin(dir.z.div(dir.y.add(0.16)).mul(1.7)).mul(1.4))).mul(0.5).add(0.5);
    const cirrus = streak.pow(3).mul(t.smoothstep(0.1, 0.35, dir.y)).mul(0.13);
    // a moon, and stars in every direction, once it is dark and the sky is open
    const cell = dir.mul(46), star = t.fract(t.sin(t.dot(t.floor(cell), t.vec3(12.9898, 78.233, 37.719))).mul(43758.5453)), dot = t.fract(cell).sub(0.5).length(), night = t.vec3(0.85, 0.9, 1).mul(t.step(0.965, star).mul(t.smoothstep(0.24, 0.04, dot)).mul(star.sub(0.965).mul(26)).mul(this.faint as any).mul(t.smoothstep(0.03, 0.25, dir.y)).add(t.smoothstep(0.99925, 0.9994, s).mul(1.4))).mul(t.smoothstep(0.5, 0.9, look.dusk)).mul(look.grey.oneMinus());
    m.colorNode = skyColor(dir).add(t.vec3(1, 0.93, 0.8).mul(t.smoothstep(0.9993, 0.9997, s).mul(9).mul(t.float(1).sub(look.dusk)).mul(look.grey.oneMinus()))).add(cirrus.mul(t.float(1).sub(look.dusk.mul(0.9))).mul(look.grey.oneMinus())).add(night);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m); this.dome.renderOrder = -10; this.dome.frustumCulled = false; scene.add(this.dome);
    this.air = new THREE.HemisphereLight(0xb9d8f5, 0x8a8257, 1.55); scene.add(this.air);
    const L = this.sun = new THREE.DirectionalLight(0xffe2b4, 3.5); scene.add(L, L.target);
    if (shadow) { L.castShadow = true; L.shadow.mapSize.set(shadow, shadow); const c = L.shadow.camera, r = 60; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 600; L.shadow.bias = -0.0003; L.shadow.normalBias = 0.03; }

    const rnd = makeRng(77), pos: number[] = [], size: number[] = [];
    const cloud = (x: number, y: number, z: number, w: number, n: number) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * w, up = (1 - r / w) * w * 0.55 * rnd(); pos.push(x + Math.cos(a) * r, y + up, z + Math.sin(a) * r * 0.75, up / (w * 0.55)); size.push(w * (0.42 + 0.35 * rnd()) * (1.15 - 0.45 * r / w), rnd() * 6.283); } };
    for (const q of thermals) cloud(q.x, q.top + 170, q.z, 250 + q.r * 0.5, puffs);
    if (low) for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + rnd() * 0.2, r = 5200 + rnd() * 6500; cloud(Math.cos(a) * r, low + 1500 + rnd() * 900, Math.sin(a) * r, 380 + rnd() * 380, puffs); }
    else for (let i = 0; i < 16; i++) cloud((rnd() - 0.5) * 21000, 3500 + rnd() * 700, 5200 + rnd() * 5000, 380 + rnd() * 330, puffs);
    if (!low) for (let i = 0; i < 9; i++) cloud((rnd() - 0.5) * 20000, 3900 + rnd() * 500, -6500 - rnd() * 4500, 480 + rnd() * 420, puffs);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('ca', new THREE.InstancedBufferAttribute(new Float32Array(pos), 4)); g.setAttribute('cb', new THREE.InstancedBufferAttribute(new Float32Array(size), 2)); g.instanceCount = pos.length / 4;
    const cm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false } as any), ca = t.attribute('ca', 'vec4'), cb = t.attribute('cb', 'vec2'), q = t.positionGeometry.xy;
    cm.positionNode = ca.xyz.add(look.right.mul(q.x.mul(cb.x))).add(look.up.mul(q.y.mul(cb.x).mul(0.72)));
    const v = t.varying(q), h = t.varying(ca.w), sd = t.varying(cb.y), r = v.length(), an = t.atan(v.y, v.x);
    const edge = t.sin(an.mul(5).add(sd)).mul(0.06).add(t.sin(an.mul(9).add(sd.mul(2.3))).mul(0.045));
    const away = t.positionWorld.sub(t.cameraPosition).length();
    cm.opacityNode = t.smoothstep(0.98, 0.2, r.add(edge)).mul(0.62).mul(t.smoothstep(60, 420, away));   // thins out as you fly into it
    const lit = v.x.mul(look.right.dot(look.sun)).add(v.y.mul(look.up.dot(look.sun))).mul(0.3).add(h.mul(0.55)).add(v.y.mul(0.22)).add(0.42).clamp(0, 1);
    cm.colorNode = t.mix(t.vec3(0.5, 0.56, 0.68), t.vec3(1.12, 1.04, 0.95), lit).mul(t.mix(t.vec3(1), t.vec3(1.08, 0.8, 0.66), look.low)).mul(t.mix(t.vec3(1), t.vec3(0.7, 0.74, 0.79), look.grey)).mul(look.gloom.mul(-0.5).add(1)).mul(t.float(1).sub(look.dusk.mul(0.86)));
    this.clouds = new THREE.Mesh(g, cm); this.clouds.frustumCulled = false; this.clouds.renderOrder = 5; scene.add(this.clouds); this.fall = falling(puffs * 75); scene.add(this.fall);
  }
  /** the season, the weather and the light, all at once. `ground` is the launch's height, for snow that reaches you */
  set(w: Now, line: number, ground: number) {
    this.now = w; const [grey, thick, wet] = DAY[w.kind], [x, y, z, , , low] = LIGHT[w.hour]; SUN.set(x, y, z).normalize(); const put = (u: any, v: number) => { u.value = v; };
    put(look.grey, grey); put(look.thick, thick * (w.kind !== 'clear' ? 1 : w.season === 'summer' ? 1.5 : w.season === 'winter' ? 1.2 : 1)); put(look.wet, wet); put(look.low, low); put(look.green, w.season === 'rains' ? 1 : w.season === 'summer' ? -1 : w.season === 'winter' ? -0.35 : 0);
    put(look.white, w.kind === 'snow' ? 1 : 0); put(look.snow, w.kind === 'snow' ? Math.min(line - 900, ground - 700) : w.season === 'winter' ? line - 800 : w.season === 'rains' || w.season === 'summer' ? line + 300 : line);
    this.fall.visible = w.kind === 'rain' || w.kind === 'snow'; put(flake, w.kind === 'snow' ? 1 : 0); put(pour, 1); put(look.gloom, 0); put(look.flash, 0); this.dusk(w.hour === 'night' ? 0.86 : 0);
  }
  /** the storm where you are: darker, wetter and thicker as it comes over you; a soft pulse of light, never a flicker */
  brew(S: Storm, calm: boolean) {
    const put = (u: any, v: number) => { u.value = v; }, [grey, thick] = DAY.storm, f = S.flash * (calm ? 0.25 : 1); put(look.grey, grey + (1 - grey) * S.dark); put(look.gloom, S.dark); put(look.thick, thick + 3.2 * S.rain + 26 * S.inside); put(look.wet, S.rain); put(look.flash, f); put(pour, S.rain); this.fall.visible = S.rain > 0.06;
    this.sun.intensity = this.lit[0] * (1 - 0.86 * S.dark); this.air.intensity = this.lit[1] * (1 - 0.25 * S.dark + 0.5 * f);
  }
  /** the hour within a festival: 0 daylight, 1 night */
  dusk(k: number) {
    (look.dusk as any).value = k; const [, , , c, power] = LIGHT[this.now.hour], [, , , sun, air] = DAY[this.now.kind]; this.sun.intensity = power * sun * (1 - 0.87 * k); this.sun.color.set(c).lerp(new THREE.Color(0x8fa6ff), k); this.air.intensity = 1.55 * air * (1 - 0.74 * k);
    this.air.color.set(0xb9d8f5).lerp(new THREE.Color(0xd5dbe0), DAY[this.now.kind][0]); this.lit = [this.sun.intensity, this.air.intensity]; if (!k) (look.lamp as any).value.set(0, 0, 0);
  }
  /** keeps the sky round the camera and the shadow round the pilot, moved in whole shadow dots so edges do not crawl */
  update(cam: THREE.Camera, at: THREE.Vector3) {
    this.dome.position.setFromMatrixPosition(cam.matrixWorld);
    const step = 120 / (this.sun.shadow.mapSize.x || 1024); this.snap.copy(at).divideScalar(step).round().multiplyScalar(step);
    this.sun.target.position.copy(this.snap); this.sun.position.copy(this.snap).addScaledVector(SUN, 300);
  }
}

const flake = t.uniform(0), pour = t.uniform(1);
/** rain or snow in one draw: a box of drops that travels with the camera, all moved by the graphics card */
function falling(n: number) {
  const g = new THREE.InstancedBufferGeometry(), rnd = makeRng(31), at = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) at[i] = rnd();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ia', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide } as any), ia = t.attribute('ia', 'vec4'), q = t.positionGeometry.xy, box = t.vec3(24, 15, 24), c = look.me;
  const speed = t.mix(ia.w.mul(2).add(9), ia.w.mul(0.5).add(1.1), flake), drift = t.vec3(t.sin(look.time.mul(0.9).add(ia.w.mul(40))), 0, t.cos(look.time.mul(0.7).add(ia.x.mul(40)))).mul(flake.mul(0.5)), go = t.vec3(0.13, -1, 0.05);
  const at3 = t.fract(ia.xyz.add(go.mul(speed).mul(look.time).add(drift).sub(c).div(box))).sub(0.5).mul(box).add(c).toVar(), eye = at3.sub(c).normalize(), side = t.cross(go, eye).normalize();
  const streak = side.mul(q.x.mul(0.011)).add(go.mul(q.y.mul(0.36))), dot = look.right.mul(q.x.mul(0.036)).add(look.up.mul(q.y.mul(0.036)));
  m.positionNode = at3.add(t.mix(streak, dot, flake)); const v = t.varying(q), d = t.varying(at3.sub(c).length());
  m.opacityNode = t.mix(t.smoothstep(1, 0.2, v.y.abs()).mul(0.42), t.smoothstep(1, 0.35, v.length()).mul(0.9), flake).mul(t.smoothstep(1.8, 4.5, d)).mul(t.smoothstep(12, 8, d)).mul(pour); m.colorNode = t.vec3(0.84, 0.9, 0.96).mul(look.dusk.mul(-0.62).add(1));
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; return mesh;
}
