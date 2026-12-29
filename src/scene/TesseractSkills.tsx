import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { cosmosAudio } from '../audio/cosmosAudio';
import { TESSERACT_SKILLS, type TesseractSkill } from '../data/cosmosData';
import { useCosmosStore } from '../store/useCosmosStore';
import { createStarCoreMaterial } from './planetShaders';
import { createStarSpriteTexture } from './textures';

function SkillStarOrb({
  skill,
  expanded,
  hoveredId,
  setHoveredId,
  haloTexture,
}: {
  skill: TesseractSkill;
  expanded: boolean;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
  haloTexture: THREE.CanvasTexture;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const visualMode = useCosmosStore((s) => s.visualMode);
  const setHoveredLabel = useCosmosStore((s) => s.setHoveredLabel);
  const isHovered = hoveredId === skill.id;
  const color = visualMode === 'siddhanta' ? skill.colorSiddhanta : skill.colorStark;

  const coreMat = useMemo(
    () => createStarCoreMaterial('#ffffff', color, 1.8),
    [color]
  );

  useEffect(() => {
    return () => {
      coreMat.dispose();
    };
  }, [coreMat]);

  useFrame((state, delta) => {
    coreMat.uniforms.uTime.value = state.clock.elapsedTime + skill.position[0];
    coreMat.uniforms.uIntensity.value = isHovered ? 2.4 : 1.55;

    if (!groupRef.current) return;
    const s = isHovered ? 1.4 : 1.0 + Math.sin(state.clock.elapsedTime * 2.2 + skill.position[0]) * 0.08;
    groupRef.current.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 9));
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredId(skill.id);
    setHoveredLabel(`${skill.cluster.toUpperCase()} · ${skill.label}`);
    document.body.style.cursor = 'pointer';
    cosmosAudio.playHover();
  };

  const handleOut = () => {
    setHoveredId(null);
    setHoveredLabel(null);
    document.body.style.cursor = 'auto';
  };

  return (
    <group position={skill.position} ref={groupRef}>
      {/* Boiling Cosmic Plasma Star Orb */}
      <mesh material={coreMat} onPointerOver={handleOver} onPointerOut={handleOut}>
        <sphereGeometry args={[0.28, 28, 24]} />
      </mesh>

      {/* Soft Optical Halo Flare Sprite */}
      <sprite scale={[1.35, 1.35, 1]}>
        <spriteMaterial
          map={haloTexture}
          color={color}
          transparent
          opacity={isHovered ? 0.95 : 0.65}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>

      {expanded && (
        <Html
          center
          position={[0, 0.62, 0]}
          distanceFactor={14}
          zIndexRange={[16, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`px-2 py-0.5 rounded border text-[10px] font-mono whitespace-nowrap transition-all duration-150 ${
              isHovered
                ? 'bg-black/90 border-white text-white scale-110 shadow-[0_0_14px_rgba(255,255,255,0.45)]'
                : visualMode === 'siddhanta'
                  ? 'bg-black/70 border-amber-400/45 text-amber-100'
                  : 'bg-black/70 border-cyan-400/45 text-cyan-100'
            }`}
          >
            {skill.label}
          </div>
        </Html>
      )}
    </group>
  );
}

export function TesseractSkills() {
  const tesseractOpen = useCosmosStore((s) => s.tesseractOpen);
  const visualMode = useCosmosStore((s) => s.visualMode);
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [labelsVisible, setLabelsVisible] = useState(false);

  const haloTexture = useMemo(() => createStarSpriteTexture(), []);

  // Plasma connection filaments: Core -> every orb + intra-cluster lattice edges
  const lineGeometry = useMemo(() => {
    const verts: number[] = [];

    for (let i = 0; i < TESSERACT_SKILLS.length; i++) {
      const a = TESSERACT_SKILLS[i];
      verts.push(0, 0, 0, a.position[0], a.position[1], a.position[2]);

      for (let j = i + 1; j < TESSERACT_SKILLS.length; j++) {
        const b = TESSERACT_SKILLS[j];
        if (a.cluster === b.cluster) {
          const dx = a.position[0] - b.position[0];
          const dy = a.position[1] - b.position[1];
          const dz = a.position[2] - b.position[2];
          if (dx * dx + dy * dy + dz * dz < 46) {
            verts.push(
              a.position[0],
              a.position[1],
              a.position[2],
              b.position[0],
              b.position[1],
              b.position[2]
            );
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      lineGeometry.dispose();
    };
  }, [lineGeometry]);

  useFrame((_, delta) => {
    const target = tesseractOpen ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, Math.min(1, delta * 5.5));

    if (groupRef.current) {
      const p = progressRef.current;
      groupRef.current.visible = p > 0.02;
      groupRef.current.scale.setScalar(Math.max(0.001, p));
      groupRef.current.rotation.y += delta * 0.075;
    }

    const shouldShow = progressRef.current > 0.65 && tesseractOpen;
    if (shouldShow !== labelsVisible) {
      setLabelsVisible(shouldShow);
    }
  });

  const lineColor = visualMode === 'siddhanta' ? '#ffb84d' : '#00e5ff';

  return (
    <group ref={groupRef} visible={false}>
      <lineSegments geometry={lineGeometry}>
        <lineBasicMaterial
          color={lineColor}
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>

      {TESSERACT_SKILLS.map((skill) => (
        <SkillStarOrb
          key={skill.id}
          skill={skill}
          expanded={labelsVisible}
          hoveredId={hoveredId}
          setHoveredId={setHoveredId}
          haloTexture={haloTexture}
        />
      ))}
    </group>
  );
}
