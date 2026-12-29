import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { cosmosRuntime } from '../store/useCosmosStore';

export function PostEffects() {
  const chromaticOffset = useMemo(() => new THREE.Vector2(0.00025, 0.00025), []);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bloomRef = useRef<any>(null);

  useFrame(() => {
    const warp = cosmosRuntime.warpIntensity;
    const offset = 0.0002 + warp * 0.0032;
    chromaticOffset.set(offset, offset * 0.65);

    if (bloomRef.current) {
      bloomRef.current.intensity = 1.18 + warp * 0.9;
    }
  });

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        ref={bloomRef}
        mipmapBlur
        luminanceThreshold={0.72}
        luminanceSmoothing={0.28}
        intensity={1.18}
        radius={0.72}
      />
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={chromaticOffset}
        radialModulation={false}
        modulationOffset={0.15}
      />
      <Vignette eskil={false} offset={0.24} darkness={0.62} />
    </EffectComposer>
  );
}
