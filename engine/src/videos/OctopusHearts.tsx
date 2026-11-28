// "Gurita Punya Tiga Jantung" / "The octopus with three hearts" - 54.2 s, 60 fps, English voice + sound effects (mixed by tools/mix_audio.py).
// Timeline taken from 02-videos/octopus-hearts/phrases.json (real voice timing). Scenes: chase -> jet escape -> cut-away hearts -> blue blood -> hide in the crack -> crawl.
import React from "react";
import { VoxelVideo } from "../voxel/ui";
import { CamKey, camAt } from "../voxel/cam";
import { UnderwaterLights } from "../voxel/Lights";
import { Octopus, Fish, SeaFloor, Reef, CopperCoil, OctoPose, POSE0, V, facing } from "../voxel/sea";
import { Bubbles } from "../voxel/weather";
import { sm, bump, clamp, V3 } from "../voxel/V";
import phrases from "../../public/octopus-hearts/phrases.json";

export const FPS = 60;
// camera (t, position, look-at) follows the meaning of each phrase
const CAM: CamKey[] = [
  { t: 0.0, p: [3.0, 1.4, 5.2], l: [-0.4, 0.9, 0.2] }, { t: 2.5, p: [2.2, 1.3, 4.4], l: [-0.6, 1.0, 0.4] }, { t: 3.9, p: [1.9, 1.3, 4.0], l: [-0.2, 1.0, 0.5] },
  { t: 5.3, p: [2.0, 1.3, 3.8], l: [1.2, 1.1, 0.5] }, { t: 6.8, p: [4.6, 2.4, 3.6], l: [3.9, 2.3, -0.3] }, { t: 9.0, p: [6.6, 2.6, 3.4], l: [5.0, 2.2, -0.5] },
  { t: 10.0, p: [5.9, 2.7, 3.4], l: [5.0, 2.35, -0.5] }, { t: 12.6, p: [5.4, 2.55, 2.7], l: [5.0, 2.35, -0.5] }, { t: 15.0, p: [5.2, 2.5, 2.5], l: [5.0, 2.35, -0.5] },
  { t: 19.7, p: [5.6, 2.6, 2.9], l: [5.0, 2.35, -0.5] }, { t: 22.0, p: [6.2, 2.5, 2.5], l: [5.0, 2.35, -0.5] }, { t: 28.3, p: [3.9, 2.4, 2.5], l: [5.0, 2.35, -0.5] },
  { t: 31.5, p: [4.6, 2.3, 3.0], l: [4.6, 2.4, -0.5] }, { t: 37.8, p: [5.2, 1.6, 3.0], l: [5.0, 1.4, -0.5] }, { t: 38.4, p: [4.4, 1.0, 3.6], l: [3.4, 0.8, 0.0] },
  { t: 40.4, p: [2.6, 1.2, 3.2], l: [1.4, 0.8, -1.5] }, { t: 43.0, p: [1.6, 1.6, 5.0], l: [1.0, 1.1, -1.0] }, { t: 44.5, p: [1.8, 1.1, 3.2], l: [1.3, 0.7, -1.0] },
  { t: 46.5, p: [2.0, 1.0, 2.8], l: [1.2, 0.7, -0.5] }, { t: 50.2, p: [3.4, 0.9, 3.0], l: [2.8, 0.6, -0.5] }, { t: 54.2, p: [5.5, 1.8, 5.8], l: [4.4, 0.8, -0.3] },
];
// octopus path: p = position, l = facing direction
const H: V3 = [5.0, 2.2, -0.5];
const OPATH: CamKey[] = [
  { t: 0, p: [0.6, 0.62, 0.9], l: [-0.5, 0, 1] }, { t: 2.6, p: [0.6, 0.62, 0.9], l: [-0.5, 0, 1] }, { t: 3.1, p: [0.9, 0.9, 0.6], l: [-1, 0, 0.3] }, { t: 4.9, p: [0.9, 0.7, 0.8], l: [1, 0.2, -0.2] },
  { t: 5.4, p: [1.6, 1.3, 0.3], l: [1, 0.3, -0.4] }, { t: 6.4, p: [3.2, 2.2, -0.3], l: [1, 0.2, -0.3] }, { t: 7.8, p: [4.7, 2.6, -0.5], l: [1, 0.05, -0.2] }, { t: 9.3, p: H, l: [0.2, 0, 1] },
  { t: 36.4, p: [5.0, 2.0, -0.5], l: [-0.15, 0, 1] }, { t: 38.2, p: [4.3, 0.8, 0.3], l: [-1, -0.1, 0.3] }, { t: 38.4, p: [4.2, 0.7, 0.35], l: [-1, 0, 0.2] }, { t: 40.2, p: [1.4, 0.62, -0.7], l: [0, 0, -1] },
  { t: 40.7, p: [1.4, 0.6, -1.7], l: [0, 0, -1] }, { t: 44.0, p: [1.4, 0.6, -1.7], l: [0, 0, -1] }, { t: 44.8, p: [1.4, 0.6, -1.5], l: [0, 0, 1] }, { t: 46.5, p: [1.2, 0.56, -0.5], l: [0.2, 0, 1] },
  { t: 47.6, p: [1.2, 0.55, -0.5], l: [1, 0, 0.1] }, { t: 51.0, p: [3.2, 0.55, -0.5], l: [1, 0, 0] }, { t: 54.25, p: [5.16, 0.55, -0.5], l: [1, 0, 0] },
];
const FPATH: CamKey[] = [
  { t: 0, p: [-9.5, 2.6, -3.5], l: [0, 0, 0] }, { t: 1.6, p: [-6.0, 2.2, -2.0], l: [0, 0, 0] }, { t: 3.0, p: [-3.0, 1.4, -0.2], l: [0, 0, 0] }, { t: 4.6, p: [-2.4, 1.1, 0.0], l: [0, 0, 0] },
  { t: 5.4, p: [-2.2, 1.3, 0.1], l: [0, 0, 0] }, { t: 7.0, p: [-0.3, 1.8, -0.4], l: [0, 0, 0] }, { t: 8.6, p: [1.4, 2.2, -0.8], l: [0, 0, 0] }, { t: 9.8, p: [0.8, 3.0, -2.2], l: [0, 0, 0] }, { t: 11.5, p: [-6, 4, -6], l: [0, 0, 0] },
  { t: 38.7, p: [8.5, 2.8, -3.5], l: [0, 0, 0] }, { t: 39.8, p: [4.5, 2.0, -1.0], l: [0, 0, 0] }, { t: 40.4, p: [4.8, 2.4, -1.0], l: [0, 0, 0] }, { t: 41.2, p: [3.0, 2.7, -0.6], l: [0, 0, 0] },
  { t: 41.9, p: [0.8, 2.8, -0.6], l: [0, 0, 0] }, { t: 42.6, p: [-1.2, 2.6, -1.0], l: [0, 0, 0] }, { t: 43.6, p: [-5, 3.0, -2.5], l: [0, 0, 0] }, { t: 44.5, p: [-11, 3, -6], l: [0, 0, 0] },
];
const at = (k: CamKey[], t: number, w: "p" | "l") => camAt(k, clamp(t, 0, 54.25), (q) => q[w]);

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const op = at(OPATH, t, "p"), fd = at(OPATH, t, "l"), bob = Math.sin(t * 1.3) * (t > 9.3 && t < 36 ? 0.05 : 0.02);
  const gather = clamp(sm(4.9, 5.4, t) * (1 - sm(8.3, 9.4, t)) + 0.35 * (bump(20.5, 21.0, 21.5, t) + bump(21.8, 22.3, 22.8, t)) + 0.6 * bump(39.8, 40.4, 41.2, t));
  const cut = clamp(sm(10.0, 11.4, t) * (1 - sm(37.6, 38.3, t)) + sm(44.4, 45.4, t));
  const bigOn = clamp(1 - sm(14.3, 14.9, t) + sm(45.9, 46.4, t)), tired = sm(34.8, 36.4, t) * (1 - sm(38.2, 38.8, t));
  const worry = clamp(sm(1.0, 1.6, t) * (1 - sm(3.8, 4.3, t)) + sm(5.0, 5.4, t) * (1 - sm(9.0, 9.8, t)) + 0.5 * bump(9.6, 10.8, 12.9, t) + 0.5 * bump(38.8, 39.5, 40.6, t));
  const crawlOn = 0.8 * sm(38.3, 38.6, t) * (1 - sm(40.2, 40.6, t)) + 0.5 * sm(46.4, 46.9, t) * (1 - sm(47.4, 47.7, t)) + sm(47.6, 48.0, t);
  const onFloor = op[1] < 0.9 && !(t > 40.5 && t < 46.4);
  const P: OctoPose = { ...POSE0, gather, cut, bigOn, tired, worry, droop: 0.9 * sm(35.2, 36.8, t) * (1 - sm(37.8, 38.4, t)), amp: crawlOn, walk: t * 4.2, spread: 0.85 + 0.15 * crawlOn - 0.25 * tired,
    sway: 0.5 * (1 - 0.6 * tired), look: -0.8 * bump(0.3, 1.5, 3.0, t) + 0.6 * sm(4.9, 5.3, t) * (1 - sm(8.8, 9.4, t)), floorY: onFloor ? -(op[1] / V) : -40,
    flow: clamp(cut * (0.4 + 0.5 * bigOn) * (1 + 0.8 * bump(28.8, 31.0, 37.8, t))), oxy: sm(23.7, 24.4, t) * (1 - sm(31.5, 32.5, t)) };
  const fp = at(FPATH, t, "p"), fp2 = at(FPATH, t + 0.05, "p"), fdir: V3 = [fp2[0] - fp[0], fp2[1] - fp[1], fp2[2] - fp[2]], fishOn = t < 11.0 || (t > 38.6 && t < 44.8);
  const sq = 1 - 0.3 * bump(39.6, 40.1, 40.7, t), jet = gather;
  return (<group>
    <UnderwaterLights />
    <SeaFloor /><Reef t={t} />
    <group position={[op[0], op[1] + bob, op[2]]} quaternion={facing(fd)} scale={[V * sq * (1 - 0.15 * jet), V * (1 - 0.15 * jet), V * (1 + 0.25 * jet)]}><Octopus t={t} P={P} /></group>
    {fishOn ? <group position={fp} quaternion={facing(Math.hypot(fdir[0], fdir[2]) > 1e-5 ? fdir : [1, 0, 0])}><Fish t={t} /></group> : null}
    <CopperCoil t={t} p={[H[0] - 1.0, H[1] + 0.95, H[2] + 0.8]} a={sm(30.3, 30.9, t) * (1 - sm(32.7, 33.3, t))} />
    <Bubbles t={t} p={[0.7, 0.9, 0.9]} start={5.0} dur={4} count={40} size={1.1} seed={31} />
    <Bubbles t={t} p={[3.0, 1.7, 0.1]} start={5.8} dur={3.5} count={26} size={0.9} seed={32} />
    <Bubbles t={t} p={[5.2, 2.5, -0.4]} start={7.3} dur={3.5} count={20} size={0.8} seed={33} />
    <Bubbles t={t} p={[-4, 0.2, -3]} start={0} ambient period={6} count={14} size={0.8} seed={34} />
    <Bubbles t={t} p={[7.5, 0.2, -3.5]} start={0} ambient period={7} count={12} size={0.7} seed={35} />
  </group>);
};
export const OctopusHearts: React.FC = () => <VoxelVideo fps={FPS} keys={CAM} phrases={phrases} audio="octopus-hearts/mix.mp3" backdrop="octopus-hearts/backdrop-rays.jpg" overlays={[{ src: "octopus-hearts/bokeh-dots.jpg", opacity: 0.35, blend: "screen", drift: 2 }]}>{(t) => <Scene t={t} />}</VoxelVideo>;
