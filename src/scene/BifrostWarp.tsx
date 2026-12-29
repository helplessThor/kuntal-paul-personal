import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { cosmosRuntime } from '../store/useCosmosStore';

const STREAK_COUNT = 420;

const wormholeVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const wormholeFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uThemeBlend;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    if (uIntensity < 0.005) discard;

    // Seamless cylindrical angle coordinate so there is zero seam along the tunnel
    float theta = vUv.x * 6.2831853;
    vec2 cyl = vec2(cos(theta), sin(theta));

    // Relativistic gravitational lensing folds rushing past the camera
    float depth = vUv.y * 4.2 - uTime * 5.8;
    float warpField = fbm(cyl * 3.2 + vec2(depth * 0.45, -depth * 0.65));
    float fineStreaks = fbm(cyl * 9.5 + vec2(warpField * 1.4, depth * 1.65));

    // Sharp Einstein-Rosen lensed starlight caustics (organic filaments, never disco bars)
    float caustic = pow(max(smoothstep(0.46, 0.92, fineStreaks), 0.0), 2.4);
    float subtleFold = smoothstep(0.32, 0.85, warpField) * 0.35;

    // Fade smoothly at camera lens (vUv.y ~ 1) and distant wormhole throat (vUv.y ~ 0)
    float edgeFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
    float throatGlow = exp(-abs(vUv.y - 0.16) * 9.0) * 0.45;

    // Realistic relativistic Doppler palette: deep void -> pale ice-blue -> pure starlight white
    // With subtle warm golden-white rim in SIDDHANTA and crisp sapphire-white in STARK
    vec3 deepSpace = mix(vec3(0.04, 0.07, 0.18), vec3(0.02, 0.12, 0.28), uThemeBlend);
    vec3 dopplerBlue = vec3(0.58, 0.82, 1.0);
    vec3 starWhite = mix(vec3(1.0, 0.95, 0.86), vec3(0.9, 0.98, 1.0), uThemeBlend);

    vec3 col = deepSpace * subtleFold;
    col += mix(dopplerBlue, starWhite, caustic) * (caustic * 1.35 + throatGlow * 0.85);

    float alpha = (subtleFold * 0.38 + caustic * 0.72 + throatGlow * 0.5) * edgeFade * uIntensity * 0.82;
    if (alpha < 0.005) discard;

    gl_FragColor = vec4(col * (1.1 + uIntensity * 0.65), clamp(alpha, 0.0, 0.88));
  }
`;

interface StreakParticle {
  x: number;
  y: number;
  z: number;
  speed: number;
  thickness: number;
}

export function BifrostWarp() {
  const groupRef = useRef<THREE.Group>(null);
  const tunnelMatRef = useRef<THREE.ShaderMaterial>(null);
  const streaksRef = useRef<THREE.InstancedMesh>(null);
  const streakMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uThemeBlend: { value: 0 },
    }),
    []
  );

  // Pre-rotated ultra-thin needle geometry pointing along local Z (camera forward/back axis)
  const needleGeometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.011, 0.003, 1.0, 5);
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }, []);

  const streaks = useMemo<StreakParticle[]>(() => {
    const list: StreakParticle[] = [];
    for (let i = 0; i < STREAK_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.1 + Math.pow(Math.random(), 0.7) * 11.4;
      list.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        z: -44 + Math.random() * 50,
        speed: 0.75 + Math.random() * 1.45,
        thickness: 0.65 + Math.random() * 1.15,
      });
    }
    return list;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const forward = useMemo(() => new THREE.Vector3(), []);

  // Initialize realistic Doppler-shifted starlight colors (pure white, ice-blue, pale sapphire, warm star-white)
  useEffect(() => {
    const mesh = streaksRef.current;
    if (!mesh) return;
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#e0f2fe'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#93c5fd'),
      new THREE.Color('#fef3c7'),
    ];
    for (let i = 0; i < STREAK_COUNT; i++) {
      mesh.setColorAt(i, palette[i % palette.length]);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, []);

  useEffect(() => {
    return () => {
      needleGeometry.dispose();
    };
  }, [needleGeometry]);

  useFrame((state, delta) => {
    const intensity = cosmosRuntime.warpIntensity;

    if (tunnelMatRef.current) {
      tunnelMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      tunnelMatRef.current.uniforms.uIntensity.value = intensity;
      tunnelMatRef.current.uniforms.uThemeBlend.value = cosmosRuntime.themeBlend;
    }

    if (groupRef.current) {
      const active = intensity > 0.005;
      groupRef.current.visible = active;

      if (active) {
        // Lock the wormhole & star-streak corridor directly onto the camera's live position & orientation
        groupRef.current.position.copy(state.camera.position);
        groupRef.current.quaternion.copy(state.camera.quaternion);
        state.camera.getWorldDirection(forward);

        if (streakMatRef.current) {
          streakMatRef.current.opacity = Math.min(0.95, intensity * 1.15);
        }

        const mesh = streaksRef.current;
        if (mesh) {
          const streakLength = 0.65 + intensity * 13.5;
          const speedMult = 14 + intensity * 46;

          for (let i = 0; i < STREAK_COUNT; i++) {
            const p = streaks[i];
            p.z += delta * p.speed * speedMult;
            if (p.z > 6) {
              p.z = -44 - Math.random() * 6;
            }
            dummy.position.set(p.x, p.y, p.z);
            dummy.scale.set(p.thickness, p.thickness, streakLength * p.speed * 0.72);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Layer A: Relativistic Gravitational Wormhole Throat aligned along camera -Z */}
      <mesh position={[0, 0, -20]} rotation={[Math.PI * 0.5, 0, 0]} frustumCulled={false} renderOrder={48}>
        <cylinderGeometry args={[6.8, 3.1, 46, 48, 1, true]} />
        <shaderMaterial
          ref={tunnelMatRef}
          vertexShader={wormholeVertexShader}
          fragmentShader={wormholeFragmentShader}
          uniforms={uniforms}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* Layer B: 420 True 3D Lightspeed Star-Streak Needles */}
      <instancedMesh
        ref={streaksRef}
        args={[needleGeometry, undefined, STREAK_COUNT]}
        frustumCulled={false}
        renderOrder={50}
      >
        <meshBasicMaterial
          ref={streakMatRef}
          color="#ffffff"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}
