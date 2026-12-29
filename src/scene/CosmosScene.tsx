import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { cosmosRuntime, useCosmosStore } from '../store/useCosmosStore';
import { BifrostDock } from './BifrostDock';
import { BifrostWarp } from './BifrostWarp';
import { CameraRig } from './CameraRig';
import { CelestialNodes } from './CelestialNodes';
import { CosmosBackdrop } from './CosmosBackdrop';
import { GolayantraCore } from './GolayantraCore';
import { HoloProjectPanel } from './HoloProjectPanel';
import { PostEffects } from './PostEffects';
import { TesseractSkills } from './TesseractSkills';

interface CosmosSceneProps {
  onDprChange: (dpr: [number, number]) => void;
}

const SID_KEY = new THREE.Color('#ffcf7d');
const STARK_KEY = new THREE.Color('#38bdf8');
const SID_RIM = new THREE.Color('#ff6b00');
const STARK_RIM = new THREE.Color('#00e5ff');

export function CosmosScene({ onDprChange }: CosmosSceneProps) {
  const visualMode = useCosmosStore((s) => s.visualMode);
  const { pointer } = useThree();

  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const tmpKey = useMemo(() => new THREE.Color(), []);
  const tmpRim = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const targetBlend = visualMode === 'stark' ? 1 : 0;
    cosmosRuntime.themeBlend = THREE.MathUtils.lerp(
      cosmosRuntime.themeBlend,
      targetBlend,
      Math.min(1, delta * 3.8)
    );
    cosmosRuntime.pointerNdc.set(pointer.x, pointer.y);

    tmpKey.copy(SID_KEY).lerp(STARK_KEY, cosmosRuntime.themeBlend);
    tmpRim.copy(SID_RIM).lerp(STARK_RIM, cosmosRuntime.themeBlend);

    if (keyLightRef.current) keyLightRef.current.color.copy(tmpKey);
    if (rimLightRef.current) rimLightRef.current.color.copy(tmpRim);
  });

  return (
    <>
      <PerformanceMonitor
        onDecline={() => onDprChange([0.75, 1.25])}
        onIncline={() => onDprChange([1, 2])}
      />

      <ambientLight intensity={0.34} color="#cbd5e1" />
      <directionalLight ref={keyLightRef} position={[18, 24, 16]} intensity={1.35} />
      <directionalLight ref={rimLightRef} position={[-22, -12, -18]} intensity={0.85} />

      <CosmosBackdrop />
      <GolayantraCore />
      <TesseractSkills />
      <CelestialNodes />
      <HoloProjectPanel />
      <BifrostDock />
      <BifrostWarp />
      <CameraRig />
      <PostEffects />
    </>
  );
}
