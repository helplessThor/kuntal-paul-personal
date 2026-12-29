import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { cosmosAudio } from '../audio/cosmosAudio';
import { BIFROST_PORTALS, type BifrostPortal } from '../data/cosmosData';
import { cosmosRuntime, useCosmosStore } from '../store/useCosmosStore';
import { createGolayantraBandTexture } from './textures';

// ============================================================================
// LIQUID COSMIC EVENT-HORIZON VORTEX SHADER (STARGATE PORTAL INTERIOR)
// ============================================================================
const portalHorizonVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const portalHorizonFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uAccent;
  uniform float uHover;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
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
      p = p * 2.04 + vec2(1.9, 6.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p) + 1e-5;
    if (r > 1.0) discard;

    float a = atan(p.y, p.x);

    // Swirling liquid-mercury gravitational ripples inside the Stargate event horizon
    float swirlAngle = a + r * 3.4 - uTime * (1.1 + uHover * 1.4);
    vec2 swirlUv = vec2(cos(swirlAngle), sin(swirlAngle)) * r * 2.6;
    float liquid = fbm(swirlUv + vec2(uTime * 0.35, -uTime * 0.25));
    float ripple = 0.5 + 0.5 * sin(r * 22.0 - uTime * (3.2 + uHover * 2.5) + liquid * 4.5);

    // Distant micro-stars glittering inside the dark cosmic portal depth
    float stars = pow(max(noise2(p * 18.0 + vec2(uTime * 0.08)), 0.0), 10.0) * 2.4;

    // Blazing energy rim corona hugging the inner edge of the Stargate ring
    float rim = smoothstep(0.62, 0.97, r) * smoothstep(1.0, 0.93, r);
    float innerCore = exp(-r * 3.2) * (0.45 + uHover * 0.55);

    vec3 deepVoid = vec3(0.015, 0.025, 0.065);
    vec3 col = deepVoid + uAccent * (liquid * 0.45 + ripple * 0.28 + innerCore * 0.75);
    col += mix(uAccent, vec3(1.0, 0.97, 0.9), 0.65) * (rim * (1.35 + uHover * 0.85) + stars);

    float alpha = (0.72 + rim * 0.28 + uHover * 0.15) * smoothstep(1.0, 0.94, r);
    gl_FragColor = vec4(col * (1.05 + uHover * 0.45), clamp(alpha, 0.0, 0.96));
  }
`;

const SID_FRAME = new THREE.Color('#2a2015');
const STARK_FRAME = new THREE.Color('#0f2238');
const SID_TRIM = new THREE.Color('#d99b38');
const STARK_TRIM = new THREE.Color('#00e5ff');

interface StargateProps {
  portal: BifrostPortal;
  index: number;
  position: [number, number, number];
  rotationY: number;
}

function StargateMonument({ portal, index, position, rotationY }: StargateProps) {
  const [hovered, setHovered] = useState(false);
  const shockRef = useRef(0);

  const gateGroupRef = useRef<THREE.Group>(null);
  const dialRef = useRef<THREE.Mesh>(null);
  const shockMeshRef = useRef<THREE.Mesh>(null);
  const horizonMatRef = useRef<THREE.ShaderMaterial>(null);
  const frameMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const trimMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const visualMode = useCosmosStore((s) => s.visualMode);
  const activeNodeId = useCosmosStore((s) => s.activeNodeId);
  const activeZone = useCosmosStore((s) => s.activeZone);
  const warpToNode = useCosmosStore((s) => s.warpToNode);
  const showToast = useCosmosStore((s) => s.showToast);
  const setHoveredLabel = useCosmosStore((s) => s.setHoveredLabel);

  const accent = visualMode === 'siddhanta' ? portal.colorSiddhanta : portal.colorStark;
  const accentColor = useMemo(() => new THREE.Color(accent), [accent]);
  const runeTex = useMemo(() => createGolayantraBandTexture(index % 4), [index]);

  const horizonUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color(accent) },
      uHover: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // 8 Stargate radial chevron docking clasps around the outer ring
  const chevrons = useMemo(
    () =>
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return {
          x: Math.cos(a) * 1.56,
          y: Math.sin(a) * 1.56,
          rotZ: a,
        };
      }),
    []
  );

  const tmpFrame = useMemo(() => new THREE.Color(), []);
  const tmpTrim = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    return () => {
      horizonMatRef.current?.dispose();
    };
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const blend = cosmosRuntime.themeBlend;

    // Gentle levitation of the Stargate arch above its sculpted dais
    if (gateGroupRef.current) {
      gateGroupRef.current.position.y = 2.05 + Math.sin(t * 1.35 + index * 1.2) * 0.1;
    }

    // Counter-rotating inner Devanagari rune dial
    if (dialRef.current) {
      dialRef.current.rotation.y += delta * (hovered ? 1.45 : 0.35);
    }

    if (horizonMatRef.current) {
      horizonMatRef.current.uniforms.uTime.value = t + index * 2.1;
      horizonMatRef.current.uniforms.uAccent.value.lerp(accentColor, Math.min(1, delta * 6));
      horizonMatRef.current.uniforms.uHover.value = THREE.MathUtils.lerp(
        horizonMatRef.current.uniforms.uHover.value,
        hovered ? 1 : 0,
        Math.min(1, delta * 7)
      );
    }

    tmpFrame.copy(SID_FRAME).lerp(STARK_FRAME, blend);
    tmpTrim.copy(SID_TRIM).lerp(STARK_TRIM, blend);

    if (frameMatRef.current) {
      frameMatRef.current.color.copy(tmpFrame);
      frameMatRef.current.emissive.copy(tmpTrim);
      frameMatRef.current.emissiveIntensity = hovered ? 0.55 : 0.22;
    }
    if (trimMatRef.current) {
      trimMatRef.current.color.copy(tmpTrim);
      trimMatRef.current.emissive.copy(tmpTrim);
      trimMatRef.current.emissiveIntensity = hovered ? 1.45 : 0.65;
    }

    if (shockMeshRef.current) {
      if (shockRef.current > 0) {
        shockRef.current = Math.max(0, shockRef.current - delta * 1.45);
        const progress = 1 - shockRef.current;
        const s = 1 + progress * 4.2;
        shockMeshRef.current.visible = true;
        shockMeshRef.current.scale.set(s, s, 1);
        (shockMeshRef.current.material as THREE.MeshBasicMaterial).opacity = shockRef.current * 0.92;
      } else {
        shockMeshRef.current.visible = false;
      }
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    setHoveredLabel(`STARGATE PORTAL · ${portal.label} (${portal.sublabel})`);
    document.body.style.cursor = 'pointer';
    cosmosAudio.playHover();
  };

  const handleOut = () => {
    setHovered(false);
    setHoveredLabel(null);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    shockRef.current = 1;
    cosmosAudio.playClick();

    if (portal.action === 'url') {
      window.open(portal.target, '_blank', 'noopener,noreferrer');
      showToast(`OPENING STARGATE: ${portal.label}`);
    } else if (portal.action === 'email') {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        void navigator.clipboard.writeText(portal.target);
      }
      showToast(`EMAIL SIGNAL COPIED: ${portal.target}`);
      window.location.href = `mailto:${portal.target}`;
    } else if (portal.action === 'warp') {
      warpToNode(portal.target);
    }
  };

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Sculpted Two-Tier Octagonal Floating Dais */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[1.55, 1.85, 0.22, 8]} />
        <meshStandardMaterial
          ref={frameMatRef}
          color="#2a2015"
          metalness={0.88}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[1.18, 1.42, 0.14, 8]} />
        <meshStandardMaterial
          color="#111827"
          emissive={accent}
          emissiveIntensity={hovered ? 0.65 : 0.2}
          metalness={0.85}
          roughness={0.24}
        />
      </mesh>
      {/* Recessed Pedestal Energy Conduit Ring */}
      <mesh rotation={[Math.PI * 0.5, 0, 0]} position={[0, 0.32, 0]}>
        <torusGeometry args={[1.28, 0.032, 10, 48]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>

      {/* Levitating Interdimensional Stargate Arch */}
      <group
        ref={gateGroupRef}
        position={[0, 2.05, 0]}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        {/* Outer Sculpted Metallic Stargate Ring */}
        <mesh>
          <torusGeometry args={[1.55, 0.11, 20, 64]} />
          <meshStandardMaterial
            ref={trimMatRef}
            color="#d99b38"
            emissive="#d99b38"
            emissiveIntensity={0.65}
            metalness={0.9}
            roughness={0.22}
            toneMapped={false}
          />
        </mesh>

        {/* Secondary Dark Obsidian Outer Structural Bezel */}
        <mesh>
          <torusGeometry args={[1.68, 0.055, 14, 64]} />
          <meshStandardMaterial color="#0b1120" metalness={0.92} roughness={0.2} />
        </mesh>

        {/* 8 Radial Stargate Chevron Docking Clasps */}
        {chevrons.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, 0]} rotation={[0, 0, c.rotZ]}>
            <mesh>
              <boxGeometry args={[0.26, 0.18, 0.26]} />
              <meshStandardMaterial color="#18181b" metalness={0.92} roughness={0.22} />
            </mesh>
            <mesh position={[-0.08, 0, 0.12]}>
              <boxGeometry args={[0.09, 0.07, 0.05]} />
              <meshBasicMaterial color={accent} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {/* Inner Counter-Rotating Devanagari Astronomical Rune Dial */}
        <mesh ref={dialRef} rotation={[Math.PI * 0.5, 0, 0]}>
          <cylinderGeometry args={[1.38, 1.38, 0.16, 64, 1, true]} />
          <meshStandardMaterial
            map={runeTex.map}
            emissiveMap={runeTex.map}
            emissive={accent}
            emissiveIntensity={hovered ? 1.55 : 0.78}
            metalness={0.85}
            roughness={0.25}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>

        {/* Living Liquid Event-Horizon Wormhole Vortex */}
        <mesh>
          <circleGeometry args={[1.3, 48]} />
          <shaderMaterial
            ref={horizonMatRef}
            vertexShader={portalHorizonVertex}
            fragmentShader={portalHorizonFragment}
            uniforms={horizonUniforms}
            side={THREE.DoubleSide}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Twin Levitating Flanking Anchor Shards */}
        <mesh position={[-1.92, -0.35, 0]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[0.08, 1.05, 0.12]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive={accent}
            emissiveIntensity={hovered ? 1.4 : 0.45}
            metalness={0.9}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[1.92, -0.35, 0]} rotation={[0, 0, -0.18]}>
          <boxGeometry args={[0.08, 1.05, 0.12]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive={accent}
            emissiveIntensity={hovered ? 1.4 : 0.45}
            metalness={0.9}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>

        {/* Expanding 3D Portal Shockwave Pulse on Click */}
        <mesh ref={shockMeshRef} visible={false}>
          <ringGeometry args={[1.35, 1.58, 48]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Zone-Scoped Borderless Editorial Portal Label (only shown in BIFROST DOCK or on hover) */}
      {(activeZone === 'dock' || hovered) && !activeNodeId && (
        <Html
          center
          position={[0, 4.25, 0]}
          distanceFactor={15.5}
          zIndexRange={[12, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="flex flex-col items-center text-center font-mono whitespace-nowrap">
            <div
              className={`text-[10.5px] font-semibold tracking-[0.26em] uppercase drop-shadow-[0_1px_10px_rgba(0,0,0,0.98)] transition-transform duration-200 ${
                hovered ? 'text-white scale-110' : 'text-white/90'
              }`}
            >
              {portal.label}
            </div>
            <div
              className={`text-[8.5px] tracking-[0.14em] mt-0.5 drop-shadow-[0_1px_8px_rgba(0,0,0,0.98)] ${
                visualMode === 'siddhanta' ? 'text-amber-200/75' : 'text-cyan-200/75'
              }`}
            >
              {portal.sublabel}
            </div>
            <div
              className={`h-px w-8 mt-1 ${
                visualMode === 'siddhanta'
                  ? 'bg-gradient-to-r from-transparent via-amber-400/75 to-transparent'
                  : 'bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent'
              }`}
            />
          </div>
        </Html>
      )}
    </group>
  );
}

export function BifrostDock() {
  const visualMode = useCosmosStore((s) => s.visualMode);

  // Semicircle of 5 Interdimensional Stargate Monuments below the southern ecliptic plane
  const placements = useMemo(() => {
    const radius = 15.5;
    return BIFROST_PORTALS.map((portal, idx) => {
      const t = idx / (BIFROST_PORTALS.length - 1);
      const angle = THREE.MathUtils.lerp(-Math.PI * 0.28, Math.PI * 0.28, t);
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius - 7.5;
      return {
        portal,
        index: idx,
        position: [x, -11.5, z] as [number, number, number],
        rotationY: angle,
      };
    });
  }, []);

  const dockAccent = visualMode === 'siddhanta' ? '#ffb84d' : '#00e5ff';

  return (
    <group>
      {/* Subtle Southern Ecliptic Stargate Causeway Arc */}
      <mesh position={[0, -11.58, -7.5]} rotation={[Math.PI * 0.5, 0, 0]}>
        <ringGeometry args={[14.9, 16.1, 72, 1, Math.PI * 0.19, Math.PI * 0.62]} />
        <meshBasicMaterial
          color={dockAccent}
          transparent
          opacity={0.18}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {placements.map(({ portal, index, position, rotationY }) => (
        <StargateMonument
          key={portal.id}
          portal={portal}
          index={index}
          position={position}
          rotationY={rotationY}
        />
      ))}
    </group>
  );
}
