// Scene environment + night-rain lighting preset. NOTE: background/fog must be set on the THREE scene itself (useThree), not with
// <color attach="background"> inside a <group> (that attaches to the group and does nothing).
import React from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
export const SceneEnv: React.FC<{ sky: string; near?: number; far?: number; bg?: boolean }> = ({ sky, near = 22, far = 95, bg = true }) => {
  const { scene } = useThree(); scene.background = bg ? new THREE.Color(sky) : null; scene.fog = new THREE.Fog(sky, near, far); return null;   // bg=false: transparent canvas (a 2D backdrop shows through)
};
export const NightRainLights: React.FC<{ sky?: string }> = ({ sky = "#2b3138" }) => (<>
  <SceneEnv sky={sky} />
  <ambientLight color="#6f9cb8" intensity={0.75} /><hemisphereLight args={["#7fa8c4", "#3a2a20", 0.35]} />
  <directionalLight position={[-11, 9, -3]} color="#8fb3d9" intensity={0.9} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-near={1} shadow-camera-far={30} shadow-bias={-0.0006} />
</>);
// Underwater preset: teal fog that matches the backdrop image, cool ambient + one warm sun from above (the only shadow caster).
export const UnderwaterLights: React.FC<{ fog?: string }> = ({ fog = "#0e6672" }) => (<>
  <SceneEnv sky={fog} near={8} far={42} bg={false} />
  <ambientLight color="#7fd0d8" intensity={1.0} /><hemisphereLight args={["#a5e6ee", "#2a6a60", 0.5]} />
  <directionalLight position={[-5, 12, 6]} color="#ffe3a8" intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0006} />
</>);
