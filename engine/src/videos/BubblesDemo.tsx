// Demo of voxel <Bubbles>: a one-shot burst (like a jet escape) plus a continuous ambient stream. No audio.
import React from "react";
import { VoxelVideo } from "../voxel/ui";
import { CamKey } from "../voxel/cam";
import { Bubbles } from "../voxel/weather";
import { Vx } from "../voxel/V";
import { SceneEnv } from "../voxel/Lights";

const KEYS: CamKey[] = [{ t: 0, p: [0, 0.6, 6], l: [0, 1.7, 0] }, { t: 4, p: [0.4, 0.9, 5.6], l: [0, 1.8, 0] }];
const Scene: React.FC<{ t: number }> = ({ t }) => (<group>
  <SceneEnv sky="#0d3340" near={8} far={30} />
  <ambientLight color="#6fb7c9" intensity={0.9} /><directionalLight position={[-4, 8, 4]} color="#ffe2b0" intensity={1.3} />
  <Vx p={[0, -0.4, 0]} s={[12, 0.8, 8]} c="#c9a66b" /><Vx p={[-2.2, 0.1, -1]} s={[1.2, 0.8, 1.2]} c="#4f6f86" /><Vx p={[2.4, 0.3, -1.5]} s={[1.5, 1.2, 1.4]} c="#3e5a70" />
  <Bubbles t={t} p={[-0.4, 0.3, 0]} start={0.2} dur={4} />
  <Bubbles t={t} p={[2.1, 0.8, -1.2]} start={0} ambient period={5} count={14} size={0.7} seed={5} />
</group>);
export const BubblesDemo: React.FC = () => <VoxelVideo fps={60} keys={KEYS}>{(t) => <Scene t={t} />}</VoxelVideo>;
