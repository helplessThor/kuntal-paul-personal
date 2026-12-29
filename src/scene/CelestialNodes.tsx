import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { cosmosAudio } from '../audio/cosmosAudio';
import { COSMOS_NODES, type CosmosNode } from '../data/cosmosData';
import { cosmosRuntime, useCosmosStore } from '../store/useCosmosStore';
import {
  createAccretionMaterial,
  createAtmosphereMaterial,
  createCloudLayerMaterial,
  createPlanetaryRingMaterial,
  createPlanetMaterial,
  createPulsarJetMaterial,
  createStarCoreMaterial,
  type PlanetBiome,
} from './planetShaders';

interface PlanetSpec {
  biome: PlanetBiome;
  seed: number;
  primary: string;
  secondary: string;
  accent: string;
  atmosphere: string;
  atmosphereIntensity: number;
  hasClouds?: boolean;
  cloudTint?: string;
  ring?: {
    inner: number;
    outer: number;
    colorA: string;
    colorB: string;
    tiltX: number;
    tiltZ: number;
    medallionMode?: boolean;
  };
  moons?: Array<{ radius: number; dist: number; speed: number; tilt: number; color: string }>;
  isPulsar?: boolean;
  isBinary?: boolean;
  hasAccretion?: { inner: number; outer: number; innerColor: string; outerColor: string; tiltX: number };
}

function getPlanetSpec(node: CosmosNode, index: number): PlanetSpec {
  const seed = (index + 1) * 1.73;

  switch (node.archetype) {
    case 'transit-orb':
      // BusBabu: Emerald Biosphere Exoplanet + Clouds + Shimmering Golden Dust Ring
      return {
        biome: 'emerald-biosphere',
        seed,
        primary: '#0b6e4f',
        secondary: '#34d399',
        accent: '#fbbf24',
        atmosphere: '#34d399',
        atmosphereIntensity: 1.15,
        hasClouds: true,
        cloudTint: '#ecfdf5',
        ring: { inner: 1.28, outer: 1.98, colorA: '#fbbf24', colorB: '#10b981', tiltX: 1.22, tiltZ: 0.25 },
      };

    case 'topo-earth':
      // SadakLive: Hyperrealistic Terra / Earth-like World + Weather Clouds + Moon
      return {
        biome: 'terrestrial-ocean',
        seed,
        primary: '#0b3b75',
        secondary: '#2d6a4f',
        accent: '#38bdf8',
        atmosphere: '#38bdf8',
        atmosphereIntensity: 1.25,
        hasClouds: true,
        cloudTint: '#f8fafc',
        moons: [{ radius: 0.22, dist: 1.78, speed: 0.65, tilt: 0.35, color: '#cbd5e1' }],
      };

    case 'acoustic-pulsar':
      // OmniPlay: Relativistic Millisecond Pulsar Star + Accretion Disk + Polar Jets
      return {
        biome: 'lava-magma-world',
        seed,
        primary: '#6366f1',
        secondary: '#ff7b33',
        accent: '#fde68a',
        atmosphere: '#818cf8',
        atmosphereIntensity: 1.5,
        isPulsar: true,
        hasAccretion: {
          inner: 0.96,
          outer: 2.35,
          innerColor: '#fff7d6',
          outerColor: '#ff6b2b',
          tiltX: 1.32,
        },
      };

    case 'holo-prism':
      // VikasTracker: Cryo-Volcanic Europa Ice World + Subsurface Rifts + Icy Ring
      return {
        biome: 'ice-europa',
        seed,
        primary: '#93c5fd',
        secondary: '#0ea5e9',
        accent: '#38bdf8',
        atmosphere: '#7dd3fc',
        atmosphereIntensity: 1.2,
        ring: { inner: 1.32, outer: 1.85, colorA: '#bae6fd', colorB: '#38bdf8', tiltX: 1.15, tiltZ: -0.35 },
      };

    case 'data-mesh':
      // Telecom DQ & UC Engine: Ringed Super-Saturn Gas Giant + 2 Icy Moons
      return {
        biome: 'gas-giant-banded',
        seed,
        primary: '#b4783c',
        secondary: '#e7c288',
        accent: '#f59e0b',
        atmosphere: '#fbbf24',
        atmosphereIntensity: 1.05,
        ring: { inner: 1.28, outer: 2.45, colorA: '#e7c288', colorB: '#92623a', tiltX: 1.28, tiltZ: 0.18 },
        moons: [
          { radius: 0.16, dist: 2.68, speed: 0.45, tilt: 0.15, color: '#e2e8f0' },
          { radius: 0.13, dist: 2.95, speed: -0.32, tilt: -0.22, color: '#fed7aa' },
        ],
      };

    case 'medallion-rings':
      // Deloitte Finance Medallion Lakehouse: Gilded Gas Giant + 4-Tier Bronze/Silver/Gold/Platinum Rings
      return {
        biome: 'gas-giant-banded',
        seed,
        primary: '#334155',
        secondary: '#94a3b8',
        accent: '#fbbf24',
        atmosphere: '#7dd3fc',
        atmosphereIntensity: 1.1,
        ring: {
          inner: 1.22,
          outer: 2.42,
          colorA: '#fbbf24',
          colorB: '#e0f2fe',
          tiltX: 1.32,
          tiltZ: -0.22,
          medallionMode: true,
        },
      };

    case 'cloud-relay':
      // Cognizant Global Cloud Platforms: Oceanic Super-Earth + Dense Clouds + Twin Moons
      return {
        biome: 'terrestrial-ocean',
        seed,
        primary: '#0369a1',
        secondary: '#c28538',
        accent: '#60a5fa',
        atmosphere: '#60a5fa',
        atmosphereIntensity: 1.2,
        hasClouds: true,
        cloudTint: '#e0f2fe',
        moons: [
          { radius: 0.19, dist: 1.72, speed: 0.58, tilt: 0.48, color: '#93c5fd' },
          { radius: 0.15, dist: 2.15, speed: -0.42, tilt: -0.52, color: '#fdba74' },
        ],
      };

    case 'binary-moons':
      // Cupola OS & Pankhudi: Binary Exoplanets (Volcanic Magma + Cryo-Ice World)
      return {
        biome: 'lava-magma-world',
        seed,
        primary: '#7c2d12',
        secondary: '#f97316',
        accent: '#fb923c',
        atmosphere: '#f97316',
        atmosphereIntensity: 1.25,
        isBinary: true,
        ring: { inner: 1.55, outer: 2.15, colorA: '#fb923c', colorB: '#38bdf8', tiltX: 1.48, tiltZ: 0.12 },
      };

    case 'f1-vortex':
      // F1 Racing Data Analytics: Incandescent Volcanic Magma World + Fiery Accretion Disk
      return {
        biome: 'lava-magma-world',
        seed,
        primary: '#450a0a',
        secondary: '#ef4444',
        accent: '#f97316',
        atmosphere: '#ef4444',
        atmosphereIntensity: 1.35,
        hasAccretion: {
          inner: 1.18,
          outer: 2.25,
          innerColor: '#fef08a',
          outerColor: '#ef4444',
          tiltX: 1.36,
        },
      };

    case 'manuscript-monolith':
      // Research Archives: Golden Astral Desert World + Luminous Chronometric Ring
      return {
        biome: 'desert-dune',
        seed,
        primary: '#78350f',
        secondary: '#d97706',
        accent: '#ffd166',
        atmosphere: '#fbbf24',
        atmosphereIntensity: 1.22,
        ring: { inner: 1.3, outer: 2.15, colorA: '#ffd166', colorB: '#b45309', tiltX: 1.2, tiltZ: 0.3 },
      };

    case 'astrolabe-crown':
      // Credentials & Honors: Sovereign Sapphire-Gold World + Ring + 6 Certification Moons
      return {
        biome: 'emerald-biosphere',
        seed,
        primary: '#1e3a8a',
        secondary: '#eab308',
        accent: '#ffd166',
        atmosphere: '#60a5fa',
        atmosphereIntensity: 1.25,
        ring: { inner: 1.26, outer: 1.92, colorA: '#fde68a', colorB: '#60a5fa', tiltX: 1.35, tiltZ: -0.18 },
        moons: [0, 1, 2, 3, 4, 5].map((i) => ({
          radius: 0.13,
          dist: 2.15 + (i % 2) * 0.25,
          speed: 0.35 + i * 0.06,
          tilt: (i - 2.5) * 0.22,
          color: i % 2 === 0 ? '#fde68a' : '#bae6fd',
        })),
      };
  }
}

interface PlanetaryBodyProps {
  node: CosmosNode;
  index: number;
  hovered: boolean;
  worldCenterRef: React.MutableRefObject<THREE.Vector3>;
}

function PlanetaryBody({ node, index, hovered, worldCenterRef }: PlanetaryBodyProps) {
  const spec = useMemo(() => getPlanetSpec(node, index), [node, index]);

  const spinRef = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);
  const binaryGroupRef = useRef<THREE.Group>(null);
  const moonsGroupRef = useRef<THREE.Group>(null);

  const planetMat = useMemo(
    () =>
      spec.isPulsar
        ? createStarCoreMaterial('#fff7d6', '#ff6b2b', 1.9)
        : createPlanetMaterial({
            biome: spec.biome,
            seed: spec.seed,
            primary: spec.primary,
            secondary: spec.secondary,
            accent: spec.accent,
          }),
    [spec]
  );

  const companionMat = useMemo(
    () =>
      spec.isBinary
        ? createPlanetMaterial({
            biome: 'ice-europa',
            seed: spec.seed + 5.1,
            primary: '#7dd3fc',
            secondary: '#0284c7',
            accent: '#22d3ee',
          })
        : null,
    [spec]
  );

  const atmoMat = useMemo(
    () => createAtmosphereMaterial(spec.atmosphere, spec.atmosphereIntensity),
    [spec.atmosphere, spec.atmosphereIntensity]
  );

  const companionAtmoMat = useMemo(
    () => (spec.isBinary ? createAtmosphereMaterial('#22d3ee', 1.2) : null),
    [spec.isBinary]
  );

  const cloudMat = useMemo(
    () => (spec.hasClouds ? createCloudLayerMaterial(spec.seed + 11.4, spec.cloudTint ?? '#f8fafc') : null),
    [spec.hasClouds, spec.seed, spec.cloudTint]
  );

  const ringMat = useMemo(
    () =>
      spec.ring
        ? createPlanetaryRingMaterial({
            innerRadius: spec.ring.inner,
            outerRadius: spec.ring.outer,
            colorA: spec.ring.colorA,
            colorB: spec.ring.colorB,
            medallionMode: spec.ring.medallionMode,
            planetRadius: spec.isBinary ? 0.65 : 0.96,
          })
        : null,
    [spec.ring, spec.isBinary]
  );

  const accretionMat = useMemo(
    () =>
      spec.hasAccretion
        ? createAccretionMaterial({
            innerRadius: spec.hasAccretion.inner,
            outerRadius: spec.hasAccretion.outer,
            innerColor: spec.hasAccretion.innerColor,
            outerColor: spec.hasAccretion.outerColor,
          })
        : null,
    [spec.hasAccretion]
  );

  const pulsarJetMat = useMemo(
    () => (spec.isPulsar ? createPulsarJetMaterial('#93c5fd') : null),
    [spec.isPulsar]
  );

  useEffect(() => {
    return () => {
      planetMat.dispose();
      companionMat?.dispose();
      atmoMat.dispose();
      companionAtmoMat?.dispose();
      cloudMat?.dispose();
      ringMat?.dispose();
      accretionMat?.dispose();
      pulsarJetMat?.dispose();
    };
  }, [planetMat, companionMat, atmoMat, companionAtmoMat, cloudMat, ringMat, accretionMat, pulsarJetMat]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const blend = cosmosRuntime.themeBlend;

    if (planetMat.uniforms.uTime) planetMat.uniforms.uTime.value = t;
    if (planetMat.uniforms.uThemeBlend) planetMat.uniforms.uThemeBlend.value = blend;
    if (planetMat.uniforms.uHover) {
      planetMat.uniforms.uHover.value = THREE.MathUtils.lerp(
        planetMat.uniforms.uHover.value,
        hovered ? 1 : 0,
        Math.min(1, delta * 6)
      );
    }

    if (companionMat) {
      companionMat.uniforms.uTime.value = t;
      companionMat.uniforms.uThemeBlend.value = blend;
      companionMat.uniforms.uHover.value = hovered ? 1 : 0;
    }

    if (cloudMat) {
      cloudMat.uniforms.uTime.value = t;
    }

    if (accretionMat) {
      accretionMat.uniforms.uTime.value = t;
    }

    if (pulsarJetMat) {
      pulsarJetMat.uniforms.uTime.value = t;
    }

    if (ringMat) {
      ringMat.uniforms.uPlanetCenter.value.copy(worldCenterRef.current);
    }

    if (spinRef.current) {
      spinRef.current.rotation.y += delta * (spec.isPulsar ? 1.4 : 0.24);
    }

    if (cloudRef.current) {
      cloudRef.current.rotation.y += delta * 0.34;
    }

    if (binaryGroupRef.current) {
      binaryGroupRef.current.rotation.y += delta * 0.62;
    }

    if (moonsGroupRef.current) {
      moonsGroupRef.current.rotation.y += delta * 0.32;
    }
  });

  if (spec.isBinary) {
    return (
      <group>
        <group ref={binaryGroupRef}>
          {/* Volcanic Magma Exoplanet (Cupola OS) */}
          <group position={[0.78, 0.1, 0]}>
            <mesh ref={spinRef} material={planetMat}>
              <sphereGeometry args={[0.56, 48, 36]} />
            </mesh>
            <mesh material={atmoMat}>
              <sphereGeometry args={[0.66, 32, 24]} />
            </mesh>
          </group>
          {/* Cryo-Ice Exoplanet (Pankhudi AI) */}
          <group position={[-0.78, -0.1, 0]}>
            <mesh material={companionMat ?? undefined}>
              <sphereGeometry args={[0.48, 48, 36]} />
            </mesh>
            <mesh material={companionAtmoMat ?? undefined}>
              <sphereGeometry args={[0.57, 32, 24]} />
            </mesh>
          </group>
        </group>

        {spec.ring && ringMat && (
          <mesh rotation={[spec.ring.tiltX, 0, spec.ring.tiltZ]} material={ringMat}>
            <ringGeometry args={[spec.ring.inner, spec.ring.outer, 96]} />
          </mesh>
        )}
      </group>
    );
  }

  return (
    <group>
      {/* Primary Hyperrealistic Planet / Pulsar Sphere */}
      <mesh ref={spinRef} material={planetMat}>
        <sphereGeometry args={[spec.isPulsar ? 0.72 : 0.96, 64, 48]} />
      </mesh>

      {/* Swirling Volumetric Weather Cloud Shell */}
      {spec.hasClouds && cloudMat && (
        <mesh ref={cloudRef} material={cloudMat}>
          <sphereGeometry args={[0.992, 48, 36]} />
        </mesh>
      )}

      {/* Physically-Feathered Rayleigh Atmospheric Limb Halo (zero bubble edge) */}
      <mesh material={atmoMat}>
        <sphereGeometry args={[spec.isPulsar ? 1.12 : 1.18, 40, 32]} />
      </mesh>

      {/* Saturn-Style Procedural Dust & Ice Planetary Ring */}
      {spec.ring && ringMat && (
        <mesh rotation={[spec.ring.tiltX, 0, spec.ring.tiltZ]} material={ringMat}>
          <ringGeometry args={[spec.ring.inner, spec.ring.outer, 112]} />
        </mesh>
      )}

      {/* Relativistic Plasma Accretion Disk */}
      {spec.hasAccretion && accretionMat && (
        <mesh rotation={[spec.hasAccretion.tiltX, 0.15, 0]} material={accretionMat}>
          <ringGeometry args={[spec.hasAccretion.inner, spec.hasAccretion.outer, 96]} />
        </mesh>
      )}

      {/* Feathered Volumetric Relativistic Polar Jets for Millisecond Pulsar */}
      {spec.isPulsar && pulsarJetMat && (
        <group rotation={[0.25, 0, 0.18]}>
          <mesh position={[0, 1.95, 0]} material={pulsarJetMat}>
            <cylinderGeometry args={[0.38, 0.06, 3.4, 24, 1, true]} />
          </mesh>
          <mesh position={[0, -1.95, 0]} rotation={[Math.PI, 0, 0]} material={pulsarJetMat}>
            <cylinderGeometry args={[0.38, 0.06, 3.4, 24, 1, true]} />
          </mesh>
        </group>
      )}

      {/* Shaded Orbiting Lunar Moons */}
      {spec.moons && spec.moons.length > 0 && (
        <group ref={moonsGroupRef}>
          {spec.moons.map((moon, mIdx) => {
            const a = (mIdx / spec.moons!.length) * Math.PI * 2;
            return (
              <mesh
                key={mIdx}
                position={[
                  Math.cos(a) * moon.dist,
                  Math.sin(a) * moon.dist * Math.sin(moon.tilt),
                  Math.sin(a) * moon.dist,
                ]}
              >
                <sphereGeometry args={[moon.radius, 20, 16]} />
                <meshStandardMaterial
                  color={moon.color}
                  emissive={moon.color}
                  emissiveIntensity={0.22}
                  roughness={0.72}
                  metalness={0.18}
                />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}

function CelestialNodeItem({ node, index }: { node: CosmosNode; index: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const angleRef = useRef(node.orbitAngle);
  const worldCenterRef = useRef(
    new THREE.Vector3(
      Math.cos(node.orbitAngle) * node.orbitRadius,
      node.orbitY,
      Math.sin(node.orbitAngle) * node.orbitRadius
    )
  );
  const [hovered, setHovered] = useState(false);

  const activeNodeId = useCosmosStore((s) => s.activeNodeId);
  const visualMode = useCosmosStore((s) => s.visualMode);
  const warpToNode = useCosmosStore((s) => s.warpToNode);
  const setHoveredLabel = useCosmosStore((s) => s.setHoveredLabel);

  const isFocused = activeNodeId === node.id;

  useFrame((state, delta) => {
    const speedFactor = isFocused ? 0.08 : 1.0;
    angleRef.current += delta * node.orbitSpeed * speedFactor;

    const x = Math.cos(angleRef.current) * node.orbitRadius;
    const z = Math.sin(angleRef.current) * node.orbitRadius;
    const y = node.orbitY + Math.sin(state.clock.elapsedTime * 0.75 + node.orbitAngle) * 0.3;

    worldCenterRef.current.set(x, y, z);

    if (groupRef.current) {
      groupRef.current.position.set(x, y, z);
      const targetScale = node.scale * (hovered ? 1.14 : isFocused ? 1.08 : 1.0);
      groupRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        Math.min(1, delta * 7)
      );

      let worldPos = cosmosRuntime.nodePositions.get(node.id);
      if (!worldPos) {
        worldPos = new THREE.Vector3();
        cosmosRuntime.nodePositions.set(node.id, worldPos);
      }
      worldPos.set(x, y, z);
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    setHoveredLabel(`${node.name} · ${node.subtitle}`);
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
    cosmosAudio.playClick();
    warpToNode(node.id);
  };

  return (
    <group
      ref={groupRef}
      position={[
        Math.cos(node.orbitAngle) * node.orbitRadius,
        node.orbitY,
        Math.sin(node.orbitAngle) * node.orbitRadius,
      ]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      <PlanetaryBody
        node={node}
        index={index}
        hovered={hovered || isFocused}
        worldCenterRef={worldCenterRef}
      />

      {/* Pure Cinema Spatial Reticle Callout — strictly hover-only, zero boxed clutter at rest */}
      {hovered && !activeNodeId && (
        <Html
          center
          position={[0, 2.25, 0]}
          distanceFactor={20}
          zIndexRange={[14, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="flex flex-col items-center whitespace-nowrap">
            <div className="text-[11px] font-mono font-semibold tracking-[0.28em] uppercase text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.98)]">
              {node.name}
            </div>
            <div
              className={`text-[8.5px] font-mono tracking-[0.2em] uppercase mt-0.5 drop-shadow-[0_1px_8px_rgba(0,0,0,0.98)] ${
                visualMode === 'siddhanta' ? 'text-amber-300/85' : 'text-cyan-300/85'
              }`}
            >
              {node.badge ?? node.shortLabel}
            </div>
            <div
              className={`w-px h-4 mt-1 ${
                visualMode === 'siddhanta'
                  ? 'bg-gradient-to-b from-amber-300/80 to-transparent'
                  : 'bg-gradient-to-b from-cyan-300/80 to-transparent'
              }`}
            />
          </div>
        </Html>
      )}
    </group>
  );
}

export function CelestialNodes() {
  const orbitMat1 = useRef<THREE.LineBasicMaterial>(null);
  const orbitMat2 = useRef<THREE.LineBasicMaterial>(null);
  const orbitMat3 = useRef<THREE.LineBasicMaterial>(null);

  const sidColor = useMemo(() => new THREE.Color('#ffb84d'), []);
  const starkColor = useMemo(() => new THREE.Color('#00e5ff'), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  // Fine astronomical orbital filament tracks (subtle, realistic)
  const orbitGeos = useMemo(() => {
    const makeOrbit = (radius: number, y: number, segs: number) => {
      const pts: number[] = [];
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 0.65) / segs) * Math.PI * 2;
        pts.push(
          Math.cos(a0) * radius,
          y,
          Math.sin(a0) * radius,
          Math.cos(a1) * radius,
          y,
          Math.sin(a1) * radius
        );
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      return geo;
    };
    return [makeOrbit(13.5, 0, 120), makeOrbit(23.5, 0, 160), makeOrbit(32.5, 4.8, 180)];
  }, []);

  useEffect(() => {
    return () => {
      for (const g of orbitGeos) g.dispose();
    };
  }, [orbitGeos]);

  useFrame(() => {
    tmpColor.copy(sidColor).lerp(starkColor, cosmosRuntime.themeBlend);
    if (orbitMat1.current) orbitMat1.current.color.copy(tmpColor);
    if (orbitMat2.current) orbitMat2.current.color.copy(tmpColor);
    if (orbitMat3.current) orbitMat3.current.color.copy(tmpColor);
  });

  return (
    <group>
      <lineSegments geometry={orbitGeos[0]}>
        <lineBasicMaterial ref={orbitMat1} color="#ffb84d" transparent opacity={0.07} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={orbitGeos[1]}>
        <lineBasicMaterial ref={orbitMat2} color="#ffb84d" transparent opacity={0.05} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={orbitGeos[2]}>
        <lineBasicMaterial ref={orbitMat3} color="#ffb84d" transparent opacity={0.035} depthWrite={false} />
      </lineSegments>

      {COSMOS_NODES.map((node, index) => (
        <CelestialNodeItem key={node.id} node={node} index={index} />
      ))}
    </group>
  );
}
