// Underwater kit: voxel Octopus (hollow shell with cut-away + 3 hearts + blue blood), friendly Fish, sea floor, rocks with a cave, kelp, coral, copper coil.
// Everything is a pure function of time t (no randomness at render). Octopus is built in VOXEL units (1 voxel = V world units).
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Vx, Glow, rng, sm, bump, clamp, V3 } from "./V";

export const V = 0.2;                                                    // octopus voxel size (world units)
export const OCTO = { body: "#E2704A", spot: "#F4A27A", belly: "#F7D3B8", eyeW: "#FFF4D6", pupil: "#1B1B22" };
export const FISH = { body: "#5B6E85", belly: "#DCE6EA", fin: "#3F5163", eye: "#1B1B22" };
export const facing = (dir: V3, up: V3 = [0, 1, 0]) => { const m = new THREE.Matrix4(); m.lookAt(new THREE.Vector3(...dir), new THREE.Vector3(), new THREE.Vector3(...up)); return new THREE.Quaternion().setFromRotationMatrix(m); };
const Bar: React.FC<{ a: V3; b: V3; w: number; c: string; e?: string; ei?: number; shadow?: boolean }> = ({ a, b, w, c, e, ei, shadow = true }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(); if (len < 1e-4) return null; d.normalize();
  return <group position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)}><Vx p={[0, 0, 0]} s={[w, len + 0.25, w]} c={c} e={e} ei={ei} shadow={shadow} /></group>;
};
const lerp3 = (a: V3, b: V3, f: number): V3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];

// ---- head: hollow voxel shell. Front half (z>=1) pops away with `cut` to show the hearts ----------------------------------------------------------
type HV = { x: number; y: number; z: number; c: string; h: number };
const HEAD: HV[] = (() => { const out: HV[] = []; for (let x = -4; x <= 4; x++) for (let y = -3; y <= 4; y++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(x, (y - 0.4) / 1.12, z); if (d <= 3.3 && d > 2.3 && y >= -2 && y <= 3) { const h = (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 1000 / 1000; out.push({ x, y, z, h, c: y <= -1 ? OCTO.belly : h < 0.16 ? OCTO.spot : OCTO.body }); } } return out; })();
const HeadShell: React.FC<{ cut: number }> = ({ cut }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { const m = ref.current!, c = new THREE.Color(); HEAD.forEach((v, i) => m.setColorAt(i, c.set(v.c))); m.instanceColor!.needsUpdate = true; }, []);
  useLayoutEffect(() => { const m = ref.current!, o = new THREE.Object3D();
    HEAD.forEach((v, i) => { const front = v.z >= 1, p = front ? clamp(cut * 1.5 - v.h * 0.5) : 0; o.position.set(v.x, v.y + p * 0.8, v.z + p * 2.2); o.scale.setScalar(Math.max(front ? 1 - sm(0, 1, p) : 1, 1e-4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[undefined, undefined, HEAD.length]} castShadow receiveShadow frustumCulled={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#ffffff" roughness={0.75} emissive="#8a2f12" emissiveIntensity={0.55} /></instancedMesh>;
};

// ---- pixel heart ----------------------------------------------------------------------------------------------------------------------------------
const HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
let _hg: THREE.BufferGeometry | null = null;
const heartGeo = () => { if (_hg) return _hg; const gs: THREE.BufferGeometry[] = []; HEART.forEach((r, ri) => [...r].forEach((ch, ci) => { if (ch === "X") { const g = new THREE.BoxGeometry(1, 1, 0.8); g.translate(ci - 3, 2.5 - ri, 0); gs.push(g); } })); _hg = mergeGeometries(gs)!; return _hg; };
const DIM = new THREE.Color("#5a2230"), LIT = new THREE.Color("#ff4d6a"), EDIM = new THREE.Color("#2a0f18"), ELIT = new THREE.Color("#ff2d55");
export const Heart: React.FC<{ p: V3; s: number; t: number; bpm: number; on: number; phase?: number }> = ({ p, s, t, bpm, on, phase = 0 }) => {
  const ph = (((t * bpm) / 60 + phase) % 1 + 1) % 1, pulse = bump(0, 0.07, 0.2, ph) + 0.55 * bump(0.26, 0.33, 0.46, ph);
  return <mesh geometry={heartGeo()} position={p} scale={s * (1 + 0.2 * on * pulse)}><meshStandardMaterial color={new THREE.Color().lerpColors(DIM, LIT, on)} emissive={new THREE.Color().lerpColors(EDIM, ELIT, on)} emissiveIntensity={0.2 + 0.25 * on + 0.55 * on * pulse} /></mesh>;
};

// ---- octopus --------------------------------------------------------------------------------------------------------------------------------------
export type OctoPose = { gather: number; droop: number; spread: number; amp: number; walk: number; sway: number; tired: number; worry: number; look: number; floorY: number; cut: number; flow: number; bigOn: number; oxy: number };
export const POSE0: OctoPose = { gather: 0, droop: 0, spread: 0.85, amp: 0, walk: 0, sway: 0.5, tired: 0, worry: 0, look: 0, floorY: -3.1, cut: 0, flow: 0, bigOn: 1, oxy: 0 };
const NSEG = 7;
const armPts = (i: number, t: number, P: OctoPose): V3[] => {
  const th = (i / 8) * Math.PI * 2 + Math.PI / 8, ox = Math.cos(th), oz = Math.sin(th), pts: V3[] = [];
  for (let k = 0; k <= NSEG; k++) {
    const s = k / NSEG, out = 2.0 + (1 - P.gather * 0.9) * P.spread * 5.0 * Math.pow(s, 0.9);
    let x = ox * out, z = oz * out, y = -1.3 - s * (1.1 + P.droop * 3.6) + Math.pow(s, 3) * 1.8 * (1 - P.amp) * (1 - P.droop);
    z -= P.gather * s * 6.2; x *= 1 - P.gather * 0.55 * s;
    y += Math.sin(t * 2.4 + th * 1.7 + s * 3.2) * P.sway * s * 0.9; x += Math.cos(t * 1.9 + th * 2.3 + s * 2.6) * P.sway * s * 0.35;
    if (P.amp > 0) { const ph = P.walk + th * 2; y += Math.max(0, Math.sin(ph)) * 1.1 * s * P.amp; z += Math.cos(ph) * 0.8 * s * P.amp * (oz > 0 ? 1 : -1) * 0.6; }
    pts.push([x, Math.max(y, P.floorY + 0.45), z]);
  }
  return pts;
};
const HUB: V3 = [0, -1.2, 0.4], HEARTS: { p: V3; s: number; bpm: number; big: boolean; ph: number }[] = [{ p: [0, 0.7, 0.4], s: 0.44, bpm: 72, big: true, ph: 0 }, { p: [-1.3, 0.0, 0.4], s: 0.23, bpm: 96, big: false, ph: 0.1 }, { p: [1.3, 0.0, 0.4], s: 0.23, bpm: 96, big: false, ph: 0.35 }];
const BLUE = "#2d6cff", BLUE_E = "#2a62ff";

export const Octopus: React.FC<{ t: number; P: OctoPose }> = ({ t, P }) => {
  const blink = (t * 0.31) % 1 < 0.03 ? 0.12 : 1, arms = Array.from({ length: 8 }, (_, i) => armPts(i, t, P)), open = P.cut, fl = P.flow;
  const eyeFade = 1 - sm(0, 0.4, P.cut), pupilH = (1.5 + 0.7 * P.worry) * blink * (1 - 0.55 * P.tired), lidH = 1.45 * P.tired, flowT = t * (0.45 + 0.5 * fl);
  const eye = (s: 1 | -1) => (<group key={s} position={[s * 1.7, 0.7, 3.1]} scale={Math.max(eyeFade, 0.0001)}>
    <Vx p={[0, 0, 0]} s={[2.3, 2.6 * blink, 0.7]} c={OCTO.eyeW} e="#fff4d6" ei={0.25} shadow={false} />
    <Vx p={[P.look * 0.35, -0.15, 0.4]} s={[P.worry > 0.3 ? 0.9 : 1.1, pupilH, 0.35]} c={OCTO.pupil} shadow={false} />
    <Vx p={[P.look * 0.35 + 0.25, 0.4, 0.62]} s={[0.45, 0.45 * blink, 0.2]} c="#ffffff" e="#ffffff" ei={1} shadow={false} />
    <Vx p={[0, 1.55 - 0.7 * P.tired * 0 + (lidH > 0 ? -0.1 : 0), 0.45]} s={[2.5, Math.max(lidH, 0.001) + 0.001, 0.6]} c={OCTO.body} shadow={false} />
    <Vx p={[0, 1.7, 0.4]} s={[2.4, P.worry > 0.05 ? 0.35 : 0.001, 0.4]} c={OCTO.body} rot={[0, 0, s * -0.4 * P.worry]} shadow={false} />
  </group>);
  return (<group>
    <HeadShell cut={open} />
    {eye(-1)}{eye(1)}
    {/* arms */}
    {arms.map((pts, i) => pts.slice(0, NSEG).map((a, k) => { const b = pts[k + 1], s = k / NSEG, w = 1.6 - 1.0 * s; return <Bar key={`${i}-${k}`} a={a} b={b} w={w} c={k === NSEG - 1 ? OCTO.spot : OCTO.body} e="#8a2f12" ei={0.5} />; }))}
    {/* interior (visible when the front shell pops away) */}
    <group scale={Math.max(open, 0.001)}>
      {HEARTS.map((h, i) => <Heart key={i} p={h.p} s={h.s} t={t} bpm={h.bpm} on={h.big ? P.bigOn : 1} phase={h.ph} />)}
      {HEARTS.map((h, i) => <Bar key={`t${i}`} a={[h.p[0] * 0.8, h.p[1] - (h.big ? 1.3 : 0.7), h.p[2]]} b={HUB} w={0.32} c={BLUE} e={BLUE_E} ei={0.5 + 0.8 * fl} shadow={false} />)}
      {arms.map((pts, i) => <Bar key={`h${i}`} a={HUB} b={pts[0]} w={0.3} c={BLUE} e={BLUE_E} ei={0.5 + 0.8 * fl} shadow={false} />)}
      {arms.map((pts, i) => pts.slice(0, 5).map((a, k) => <Bar key={`v${i}-${k}`} a={a} b={pts[k + 1]} w={0.28} c={BLUE} e={BLUE_E} ei={0.5 + 0.8 * fl} shadow={false} />))}
      {fl > 0.05 ? arms.map((pts, i) => [0, 1, 2].map((j) => { const u = ((flowT * 0.5 + i * 0.137 + j / 3) % 1) * 3, kk = Math.min(Math.floor(u), 2), p = lerp3(kk === 0 ? HUB : pts[kk - 1], pts[kk], u - kk); return <Vx key={`f${i}-${j}`} p={p} s={[0.5, 0.5, 0.5]} c="#bfe3ff" e="#7fc4ff" ei={1.4} shadow={false} />; })) : null}
      {fl > 0.05 ? HEARTS.map((h, i) => [0, 1].map((j) => { const u = (flowT * 0.7 + i * 0.3 + j / 2) % 1; return <Vx key={`g${i}-${j}`} p={lerp3([h.p[0] * 0.8, h.p[1] - (h.big ? 1.3 : 0.7), h.p[2]], HUB, u)} s={[0.5, 0.5, 0.5]} c="#bfe3ff" e="#7fc4ff" ei={1.4} shadow={false} />; })) : null}
      {[-1, 1].map((s) => (<group key={s} position={[s * 2.0, -0.1, -0.6]}>{[-0.5, 0, 0.5].map((q) => <Vx key={q} p={[q * 0.5, 0, q * 0.4]} s={[0.35, 2.0, 1.3]} c="#f0b6c8" e="#f7c6d6" ei={0.1} shadow={false} />)}</group>))}
      {P.oxy > 0.02 ? [-1, 1].map((s) => [0, 1, 2, 3, 4, 5].map((j) => { const u = (t * 0.45 + j / 6 + (s > 0 ? 0.5 : 0)) % 1; return <Vx key={`o${s}-${j}`} p={lerp3([s * 9, -0.6 + Math.sin(j) * 1.0, 5 + j * 0.2], [s * 2.0, -0.1, -0.6], u)} s={[0.5, 0.5, 0.5]} c="#e8fbff" e="#9fe8ff" ei={1.3} shadow={false} />; })) : null}
      <pointLight position={[0, 0.3, 1]} color="#ff5a7a" intensity={0.8} distance={3.0} />
    </group>
  </group>);
};

// ---- friendly big fish (slate blue, no teeth) -----------------------------------------------------------------------------------------------------
export const Fish: React.FC<{ t: number }> = ({ t }) => {
  const w = Math.sin(t * 5.2) * 0.3, w2 = Math.sin(t * 5.2 - 0.9) * 0.35, fl = Math.sin(t * 4 + 1) * 0.35;
  return (<group scale={0.28}>
    <group rotation={[0, w * 0.35, 0]}>
      <Vx p={[0, 0, 1.0]} s={[5, 5.2, 6.5]} c={FISH.body} /><Vx p={[0, -1.6, 1.2]} s={[5.04, 1.9, 6]} c={FISH.belly} />
      <Vx p={[0, 0.2, 4.7]} s={[4.4, 4.6, 3.2]} c={FISH.body} /><Vx p={[0, -0.2, 6.4]} s={[3.2, 3.2, 1.4]} c={FISH.body} /><Vx p={[0, -1.8, 4.9]} s={[4.44, 1.4, 3.0]} c={FISH.belly} />
      <Vx p={[0, -1.0, 7.15]} s={[1.9, 0.25, 0.15]} c="#1b1b22" shadow={false} /><Vx p={[-1.0, -0.78, 7.15]} s={[0.25, 0.4, 0.15]} c="#1b1b22" shadow={false} /><Vx p={[1.0, -0.78, 7.15]} s={[0.25, 0.4, 0.15]} c="#1b1b22" shadow={false} />
      {[-1, 1].map((s) => (<group key={s}>
        <Vx p={[s * 2.25, 1.0, 5.3]} s={[0.5, 1.6, 1.6]} c="#f4f0e6" e="#f4f0e6" ei={0.2} shadow={false} /><Vx p={[s * 2.55, 0.9, 5.4]} s={[0.15, 1.0, 1.0]} c={FISH.eye} shadow={false} /><Vx p={[s * 2.65, 1.3, 5.6]} s={[0.1, 0.38, 0.38]} c="#ffffff" e="#ffffff" ei={1} shadow={false} />
        <Vx p={[s * 2.25, -0.6, 5.0]} s={[0.15, 0.8, 0.8]} c="#e79a8a" shadow={false} />
        <group position={[s * 2.9, -1.0, 2.0]} rotation={[0, 0, s * (0.5 + fl)]}><Vx p={[s * 1, 0, 0]} s={[2.0, 0.5, 2.2]} c={FISH.fin} /></group>
      </group>))}
      <Vx p={[0, 3.4, 0.6]} s={[0.7, 2.6, 3.6]} c={FISH.fin} rot={[-0.2, 0, 0]} />
    </group>
    <group position={[0, 0, -2.2]} rotation={[0, w, 0]}>
      <Vx p={[0, 0, -1.4]} s={[3.4, 3.6, 3.2]} c={FISH.body} />
      <group position={[0, 0, -3.2]} rotation={[0, w2, 0]}><Vx p={[0, 0, -0.6]} s={[0.7, 5.2, 2.4]} c={FISH.fin} /><Vx p={[0, 0, -1.4]} s={[0.7, 2.6, 3.6]} c={FISH.fin} /></group>
    </group>
  </group>);
};

// ---- environment ----------------------------------------------------------------------------------------------------------------------------------
export const CAVE: V3 = [1.4, 0, -2.0];
export const SeaFloor: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null), tiles = useMemo(() => { const r = rng(9), out: { x: number; z: number; h: number; c: string }[] = [], cols = ["#cdaa6a", "#d8b878", "#bf9a5c", "#e0c488", "#c4a063"]; for (let x = -18; x <= 18; x++) for (let z = -16; z <= 9; z++) out.push({ x, z, h: 0.05 + r() * 0.1, c: cols[Math.floor(r() * cols.length)] }); return out; }, []);
  useLayoutEffect(() => { const m = ref.current!, o = new THREE.Object3D(), c = new THREE.Color(); tiles.forEach((q, i) => { o.position.set(q.x, -0.25 + q.h / 2, q.z); o.scale.set(1.0, 0.5 + q.h, 1.0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(q.c)); }); m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }, [tiles]);
  return <instancedMesh ref={ref} args={[undefined, undefined, tiles.length]} receiveShadow frustumCulled={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#ffffff" roughness={0.95} /></instancedMesh>;
};
export const Reef: React.FC<{ t: number }> = ({ t }) => {
  const d = useMemo(() => {
    const r = rng(4), rocks: { p: V3; s: V3; c: string }[] = [], rc = ["#4f6f86", "#3e5a70", "#5b7a8f", "#2f4a5c", "#6a8a9a"];
    ([[-7, -3], [-6, -6.5], [7, -5], [9, -1], [-9, 2], [3.5, -9], [-3, -10], [10.5, -7], [-4.8, 1.2], [8.5, 3]] as [number, number][]).forEach(([cx, cz]) => { const n = 4 + Math.floor(r() * 5); for (let i = 0; i < n; i++) { const w = 0.8 + r() * 1.4, h = 0.6 + r() * 1.5; rocks.push({ p: [cx + (r() - 0.5) * 2.4, h / 2 - 0.1 + (i > 3 ? 0.9 : 0), cz + (r() - 0.5) * 2.0], s: [w, h, w * (0.8 + r() * 0.5)], c: rc[Math.floor(r() * rc.length)] }); } });
    const kelp = ([[-5.6, 1.6], [7.6, -4.2], [4.8, -3.6], [-6.1, -4.5], [-3.2, -7], [8.2, -2.2], [-8.3, -1], [2.6, -6], [0.4, -8.5], [-1.8, -5.2], [9.6, -2.8], [-3.6, 3.4]] as [number, number][]).map(([x, z], i) => ({ x, z, n: 5 + (i % 5), ph: r() * 6 }));
    const coral = ([[-3.4, 0.8], [8.6, -1.4], [-6.8, 0.2], [2.2, -4.6], [-4.4, -3.6], [6.6, -3.4]] as [number, number][]).map(([x, z], i) => ({ x, z, c: i % 2 ? "#8a5cb8" : "#d9628f", s: Array.from({ length: 5 }, () => [(r() - 0.5) * 0.9, 0.2 + r() * 0.5, (r() - 0.5) * 0.9, 0.25 + r() * 0.2] as [number, number, number, number]) }));
    return { rocks, kelp, coral };
  }, []);
  const [cx, , cz] = CAVE;
  return (<group>
    {d.rocks.map((q, i) => <Vx key={i} p={q.p} s={q.s} c={q.c} shadow={false} r={0.95} />)}
    {/* the cave: a narrow crack facing +z */}
    <Vx p={[cx - 1.2, 0.8, cz]} s={[1.4, 1.6, 1.6]} c="#4a6a80" r={0.95} /><Vx p={[cx + 1.15, 0.75, cz]} s={[1.5, 1.5, 1.6]} c="#3e5a70" r={0.95} />
    <Vx p={[cx - 0.05, 1.75, cz]} s={[3.8, 0.8, 1.8]} c="#5b7a8f" r={0.95} /><Vx p={[cx, 0.8, cz - 1.0]} s={[3.0, 1.6, 0.8]} c="#2f4a5c" r={0.95} />
    <Vx p={[cx - 2.2, 0.5, cz + 0.2]} s={[1.0, 1.0, 1.2]} c="#6a8a9a" r={0.95} /><Vx p={[cx + 2.1, 0.4, cz + 0.3]} s={[0.9, 0.8, 1.0]} c="#5b7a8f" r={0.95} />
    {d.kelp.map((k, i) => (<group key={i} position={[k.x, 0, k.z]}>{Array.from({ length: k.n }, (_, j) => <Vx key={j} p={[Math.sin(t * 0.9 + k.ph + j * 0.55) * 0.05 * j, 0.3 + j * 0.52, 0]} s={[0.3, 0.55, 0.3]} c={j % 2 ? "#3c8a4a" : "#4aa05a"} shadow={false} />)}</group>))}
    {d.coral.map((c, i) => (<group key={i} position={[c.x, 0, c.z]}>{c.s.map((q, j) => <Vx key={j} p={[q[0], q[1], q[2]]} s={[q[3], q[1] * 2, q[3]]} c={c.c} shadow={false} />)}</group>))}
  </group>);
};

// ---- copper coil ----------------------------------------------------------------------------------------------------------------------------------
export const CopperCoil: React.FC<{ t: number; p: V3; a: number }> = ({ t, p, a }) => {
  if (a < 0.01) return null;
  return (<group position={p} rotation={[0, t * 0.8, 0]} scale={a * 0.15}>
    {Array.from({ length: 6 }, (_, i) => (<group key={i} position={[0, i * 0.9 - 2.2, 0]}>
      <Vx p={[0, 0, 1.3]} s={[2.8, 0.55, 0.55]} c="#c9783f" e="#a85a2a" ei={0.6} /><Vx p={[0, 0, -1.3]} s={[2.8, 0.55, 0.55]} c="#c9783f" e="#a85a2a" ei={0.6} />
      <Vx p={[1.3, 0.2, 0]} s={[0.55, 0.55, 2.8]} c="#d98a4c" e="#a85a2a" ei={0.6} /><Vx p={[-1.3, 0.2, 0]} s={[0.55, 0.55, 2.8]} c="#d98a4c" e="#a85a2a" ei={0.6} />
    </group>))}
    <Vx p={[0, -3.0, 4.5]} s={[0.5, 0.5, 6]} c="#d98a4c" e="#a85a2a" ei={0.6} /><Vx p={[0, 2.6, -4.5]} s={[0.5, 0.5, 6]} c="#d98a4c" e="#a85a2a" ei={0.6} />
    <Glow p={[0, 0, 0]} s={9} c="#ffb27a" o={0.35} />
  </group>);
};
