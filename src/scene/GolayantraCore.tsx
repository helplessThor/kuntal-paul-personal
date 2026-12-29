import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { cosmosAudio } from '../audio/cosmosAudio';
import { cosmosRuntime, useCosmosStore } from '../store/useCosmosStore';
import { createEldritchMandalaRuneTexture, createGolayantraBandTexture } from './textures';

// ============================================================================
// DOCTOR STRANGE TAO MANDALA — MULTI-LAYERED CONJURED ELDRITCH SHADER
// ============================================================================
const eldritchMandalaVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const eldritchMandalaFragment = /* glsl */ `
  uniform float uTime;
  uniform float uThemeBlend;
  uniform float uHover;
  uniform sampler2D uRuneTex;
  varying vec2 vUv;

  mat2 rot(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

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

  float fbm2(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = p * 2.05 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  }

  float sdEquilateralTriangle(vec2 p, float r) {
    const float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  // Glowing Eldritch conjured line profile (razor core + fiery bloom halo)
  float eldritchLine(float d, float width, float flicker) {
    float ad = abs(d);
    float core = smoothstep(width, width * 0.15, ad);
    float halo = exp(-ad * (28.0 / max(width * 24.0, 0.35))) * 0.45;
    return (core + halo) * flicker;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p) + 1e-5;
    float a = atan(p.y, p.x);

    if (r > 1.0) discard;

    // Living conjured fire turbulence along the mandala
    float fireNoise = fbm2(vec2(a * 4.5 + uTime * 0.9, r * 9.0 - uTime * 2.2));
    float flicker = 0.72 + 0.52 * fireNoise;

    // 1. Concentric Doctor Strange Tao Mandala boundary rings
    float rings = 0.0;
    rings += eldritchLine(r - 0.92, 0.015, flicker) * 1.15;
    rings += eldritchLine(r - 0.87, 0.008, flicker) * 0.8;
    rings += eldritchLine(r - 0.74, 0.012, flicker) * 1.0;
    rings += eldritchLine(r - 0.69, 0.007, flicker) * 0.7;
    rings += eldritchLine(r - 0.48, 0.010, flicker) * 0.9;
    rings += eldritchLine(r - 0.34, 0.008, flicker) * 0.85;
    rings += eldritchLine(r - 0.17, 0.009, flicker) * 0.95;

    // 2. Signature Doctor Strange Dual Interlocking Rotating Squares (8-Pointed Octagram)
    vec2 pSq1 = rot(uTime * 0.28) * p;
    vec2 pSq2 = rot(uTime * 0.28 + 0.785398) * p;
    float sq1 = eldritchLine(sdBox(pSq1, vec2(0.515)), 0.013, flicker);
    float sq2 = eldritchLine(sdBox(pSq2, vec2(0.515)), 0.013, flicker);
    float sq1Inner = eldritchLine(sdBox(pSq1, vec2(0.475)), 0.006, flicker) * 0.65;
    float sq2Inner = eldritchLine(sdBox(pSq2, vec2(0.475)), 0.006, flicker) * 0.65;

    // Glowing arcane node circles at all 8 corners of the interlocking squares
    float corners = 0.0;
    for (int i = 0; i < 8; i++) {
      float ca = float(i) * 0.785398 + uTime * 0.28 + 0.785398;
      vec2 cPos = vec2(cos(ca), sin(ca)) * 0.728;
      float cd = length(p - cPos);
      corners += eldritchLine(cd - 0.036, 0.008, flicker) * 0.95;
      corners += exp(-cd * 36.0) * 0.85;
    }

    // 3. Counter-rotating inner sacred Sri Yantra / Hexagram triangles
    vec2 pTri1 = rot(-uTime * 0.42) * p;
    vec2 pTri2 = rot(-uTime * 0.42 + 3.14159) * p;
    float tri1 = eldritchLine(sdEquilateralTriangle(pTri1, 0.36), 0.009, flicker);
    float tri2 = eldritchLine(sdEquilateralTriangle(pTri2, 0.36), 0.009, flicker);

    // 4. Intricate 12-fold petal arcs & radial geometric spokes
    float sectorAngle = mod(a - uTime * 0.16 + 3.14159, 0.523598) - 0.261799;
    vec2 pPetal = vec2(cos(sectorAngle), sin(sectorAngle)) * r;
    float petalArc = eldritchLine(length(pPetal - vec2(0.41, 0.0)) - 0.13, 0.006, flicker)
                   * smoothstep(0.24, 0.30, r) * smoothstep(0.60, 0.52, r) * 0.72;

    float spokes = smoothstep(0.96, 0.996, abs(sin((a + uTime * 0.1) * 8.0)))
                 * smoothstep(0.17, 0.20, r) * smoothstep(0.70, 0.66, r) * 0.55 * flicker;

    // 5. Crisp radial Devanagari & Eldritch rune disc sampled in two counter-rotating bands
    vec2 uvOuter = (rot(-uTime * 0.22) * p) * 0.5 + 0.5;
    vec2 uvInner = (rot(uTime * 0.36) * p) * 0.5 + 0.5;
    float outerRunes = texture2D(uRuneTex, uvOuter).r * smoothstep(0.71, 0.75, r) * smoothstep(0.91, 0.87, r);
    float innerRunes = texture2D(uRuneTex, uvInner).g * smoothstep(0.32, 0.36, r) * smoothstep(0.50, 0.46, r);
    float runes = (outerRunes * 1.45 + innerRunes * 1.25) * (0.8 + 0.45 * fireNoise);

    // 6. Outer sparking fiery flame corona around rim (r = 0.88..0.99)
    float flameEdge = smoothstep(0.84, 0.93, r) * smoothstep(1.0, 0.91, r);
    float sparks = pow(max(fbm2(vec2(a * 14.0 - uTime * 3.5, r * 18.0 - uTime * 4.0)), 0.0), 2.4) * flameEdge * 2.2;

    // 7. Blazing solar / Eldritch bindu center
    float coreGlow = exp(-r * 6.2) * (1.25 + 0.25 * sin(uTime * 4.0));

    float total = rings + sq1 + sq2 + sq1Inner + sq2Inner + corners + tri1 + tri2 + petalArc + spokes + runes + sparks + coreGlow;

    // Authentic Doctor Strange molten fire palette: Deep Ember -> Blazing Gold -> White-Hot Core
    vec3 sidEmber = vec3(1.0, 0.24, 0.02);
    vec3 sidGold = vec3(1.0, 0.68, 0.14);
    vec3 sidWhite = vec3(1.0, 0.95, 0.78);

    // STARK Arc-Reactor Hologram palette: Deep Cobalt -> Electric Cyan -> White-Blue Core
    vec3 starkDeep = vec3(0.02, 0.45, 1.0);
    vec3 starkCyan = vec3(0.0, 0.92, 1.0);
    vec3 starkWhite = vec3(0.84, 0.98, 1.0);

    vec3 cEmber = mix(sidEmber, starkDeep, uThemeBlend);
    vec3 cMid = mix(sidGold, starkCyan, uThemeBlend);
    vec3 cHot = mix(sidWhite, starkWhite, uThemeBlend);

    vec3 col = mix(cEmber, cMid, clamp(total * 0.65, 0.0, 1.0));
    col = mix(col, cHot, smoothstep(0.95, 2.1, total));
    col *= total * (1.28 + uHover * 0.42);

    float alpha = clamp(total * 0.92, 0.0, 1.0) * smoothstep(1.0, 0.94, r);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Depth-offset secondary holographic Eldritch halo ring shader
const subMandalaFragment = /* glsl */ `
  uniform float uTime;
  uniform float uThemeBlend;
  uniform float uDir;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p) + 1e-5;
    float a = atan(p.y, p.x);
    if (r > 1.0) discard;

    float ringA = smoothstep(0.014, 0.002, abs(r - 0.84));
    float ringB = smoothstep(0.010, 0.002, abs(r - 0.58));
    float dash = smoothstep(0.25, 0.75, sin((a + uTime * 0.55 * uDir) * 18.0));
    float ticks = smoothstep(0.86, 0.98, abs(sin((a - uTime * 0.35 * uDir) * 32.0)))
                * smoothstep(0.58, 0.62, r) * smoothstep(0.84, 0.80, r);

    float intensity = ringA * (0.45 + 0.55 * dash) + ringB * 0.65 + ticks * 0.85;
    vec3 col = mix(vec3(1.0, 0.52, 0.08), vec3(0.0, 0.88, 1.0), uThemeBlend) * intensity * 1.45;
    gl_FragColor = vec4(col, clamp(intensity * 0.68, 0.0, 0.85));
  }
`;

// ============================================================================
// GPU TANGENTIAL FLYING SPARKS RING (DOCTOR STRANGE SLING-RING SPARKS)
// ============================================================================
const SPARK_COUNT = 480;

const sparkVertexShader = /* glsl */ `
  attribute float aAngle;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aSize;

  uniform float uTime;
  uniform float uRadius;
  uniform float uHover;

  varying float vLife;
  varying float vSeed;

  void main() {
    float life = fract(aPhase + uTime * aSpeed);
    vLife = life;
    vSeed = aAngle;

    // Swirl along the outer mandala rim then fling tangentially outward like sling-ring sparks
    float theta = aAngle + uTime * (0.55 + aSpeed * 0.6);
    vec2 radial = vec2(cos(theta), sin(theta));
    vec2 tangent = vec2(-radial.y, radial.x);

    float fling = pow(life, 1.65) * (1.15 + uHover * 0.55);
    vec2 pos2d = radial * (uRadius + fling * 0.55) + tangent * (fling * 1.65);
    float zJitter = sin(aAngle * 7.0 + uTime * 4.0) * 0.25 * (0.3 + life);

    vec4 mvPos = modelViewMatrix * vec4(pos2d.x, pos2d.y, zJitter, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float fade = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.2, life);
    gl_PointSize = clamp(aSize * fade * (185.0 / max(-mvPos.z, 1.0)), 1.0, 11.0);
  }
`;

const sparkFragmentShader = /* glsl */ `
  uniform float uThemeBlend;
  varying float vLife;
  varying float vSeed;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;

    float core = pow(max(1.0 - r * 2.0, 0.0), 2.2);
    float fade = smoothstep(0.0, 0.12, vLife) * smoothstep(1.0, 0.18, vLife);

    vec3 sidCol = mix(vec3(1.0, 0.94, 0.65), vec3(1.0, 0.32, 0.02), vLife);
    vec3 starkCol = mix(vec3(0.88, 0.99, 1.0), vec3(0.0, 0.72, 1.0), vLife);
    vec3 col = mix(sidCol, starkCol, uThemeBlend) * (1.85 + 0.4 * sin(vSeed * 12.0));

    gl_FragColor = vec4(col, core * fade);
  }
`;

const SIDDHANTA_METAL = new THREE.Color('#b87928');
const STARK_METAL = new THREE.Color('#164261');
const SIDDHANTA_EMISSIVE = new THREE.Color('#ff9e2c');
const STARK_EMISSIVE = new THREE.Color('#00e5ff');

export function GolayantraCore() {
  const toggleTesseract = useCosmosStore((s) => s.toggleTesseract);
  const tesseractOpen = useCosmosStore((s) => s.tesseractOpen);
  const setHoveredLabel = useCosmosStore((s) => s.setHoveredLabel);
  const visualMode = useCosmosStore((s) => s.visualMode);

  const [hovered, setHovered] = useState(false);

  const ring0Ref = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const mandalaGroupRef = useRef<THREE.Group>(null);
  const mandalaMatRef = useRef<THREE.ShaderMaterial>(null);
  const subFrontMatRef = useRef<THREE.ShaderMaterial>(null);
  const subBackMatRef = useRef<THREE.ShaderMaterial>(null);
  const sparkMatRef = useRef<THREE.ShaderMaterial>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);

  const ringMats = useRef<(THREE.MeshStandardMaterial | null)[]>([null, null, null, null]);

  const textures = useMemo(
    () => [
      createGolayantraBandTexture(0),
      createGolayantraBandTexture(1),
      createGolayantraBandTexture(2),
      createGolayantraBandTexture(3),
    ],
    []
  );

  const runeTex = useMemo(() => createEldritchMandalaRuneTexture(), []);

  const mandalaUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uThemeBlend: { value: 0 },
      uHover: { value: 0 },
      uRuneTex: { value: runeTex },
    }),
    [runeTex]
  );

  const subFrontUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uThemeBlend: { value: 0 },
      uDir: { value: 1.0 },
    }),
    []
  );

  const subBackUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uThemeBlend: { value: 0 },
      uDir: { value: -1.0 },
    }),
    []
  );

  const sparkUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRadius: { value: 3.18 },
      uHover: { value: 0 },
      uThemeBlend: { value: 0 },
    }),
    []
  );

  const sparkGeometry = useMemo(() => {
    const positions = new Float32Array(SPARK_COUNT * 3);
    const angles = new Float32Array(SPARK_COUNT);
    const speeds = new Float32Array(SPARK_COUNT);
    const phases = new Float32Array(SPARK_COUNT);
    const sizes = new Float32Array(SPARK_COUNT);

    for (let i = 0; i < SPARK_COUNT; i++) {
      angles[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.28 + Math.random() * 0.55;
      phases[i] = Math.random();
      sizes[i] = 1.4 + Math.pow(Math.random(), 2.0) * 3.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      sparkGeometry.dispose();
    };
  }, [sparkGeometry]);

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const tmpEmissive = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const blend = cosmosRuntime.themeBlend;

    // 4 sleek outer Golayantra gimbal rings framing the Doctor Strange Mandala
    if (ring0Ref.current) {
      ring0Ref.current.rotation.y += delta * 0.18;
      ring0Ref.current.rotation.x = 0.15 + Math.sin(t * 0.22) * 0.1;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = 0.42 + Math.sin(t * 0.16) * 0.08;
      ring1Ref.current.rotation.y -= delta * 0.26;
      ring1Ref.current.rotation.z += delta * 0.11;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = Math.PI * 0.5 + Math.cos(t * 0.2) * 0.16;
      ring2Ref.current.rotation.x += delta * 0.22;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.y += delta * 0.34;
      ring3Ref.current.rotation.x -= delta * 0.28;
    }

    // Smoothly orient the 3-layer Doctor Strange Mandala & sparks toward the camera
    if (mandalaGroupRef.current) {
      mandalaGroupRef.current.quaternion.slerp(state.camera.quaternion, Math.min(1, delta * 3.8));
    }

    const hoverTarget = hovered || tesseractOpen ? 1 : 0;

    if (mandalaMatRef.current) {
      mandalaMatRef.current.uniforms.uTime.value = t;
      mandalaMatRef.current.uniforms.uThemeBlend.value = blend;
      mandalaMatRef.current.uniforms.uHover.value = THREE.MathUtils.lerp(
        mandalaMatRef.current.uniforms.uHover.value,
        hoverTarget,
        Math.min(1, delta * 6)
      );
    }

    if (subFrontMatRef.current) {
      subFrontMatRef.current.uniforms.uTime.value = t;
      subFrontMatRef.current.uniforms.uThemeBlend.value = blend;
    }

    if (subBackMatRef.current) {
      subBackMatRef.current.uniforms.uTime.value = t;
      subBackMatRef.current.uniforms.uThemeBlend.value = blend;
    }

    if (sparkMatRef.current) {
      sparkMatRef.current.uniforms.uTime.value = t;
      sparkMatRef.current.uniforms.uThemeBlend.value = blend;
      sparkMatRef.current.uniforms.uHover.value = THREE.MathUtils.lerp(
        sparkMatRef.current.uniforms.uHover.value,
        hoverTarget,
        Math.min(1, delta * 5)
      );
    }

    tmpColor.copy(SIDDHANTA_METAL).lerp(STARK_METAL, blend);
    tmpEmissive.copy(SIDDHANTA_EMISSIVE).lerp(STARK_EMISSIVE, blend);

    for (const mat of ringMats.current) {
      if (!mat) continue;
      mat.color.copy(tmpColor);
      mat.emissive.copy(tmpEmissive);
      mat.emissiveIntensity = hovered || tesseractOpen ? 1.15 : 0.65;
    }

    if (coreLightRef.current) {
      coreLightRef.current.color.copy(tmpEmissive);
      coreLightRef.current.intensity = (hovered || tesseractOpen ? 5.2 : 3.8) + Math.sin(t * 3.4) * 0.4;
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    setHoveredLabel(
      tesseractOpen ? 'COLLAPSE TESSERACT MATRIX' : 'ELDRITCH SURYA MANDALA · CLICK FOR TESSERACT SKILLS'
    );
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
    toggleTesseract();
  };

  return (
    <group onPointerOver={handleOver} onPointerOut={handleOut} onClick={handleClick}>
      <pointLight ref={coreLightRef} position={[0, 0, 0]} distance={105} decay={1.05} />

      {/* 4 Sleek Outer Surya-Golayantra Astronomical Gimbal Rings */}
      <mesh ref={ring0Ref}>
        <cylinderGeometry args={[4.55, 4.55, 0.28, 96, 1, true]} />
        <meshStandardMaterial
          ref={(el) => {
            ringMats.current[0] = el;
          }}
          map={textures[0].map}
          emissiveMap={textures[0].map}
          bumpMap={textures[0].bumpMap}
          bumpScale={0.035}
          metalness={0.86}
          roughness={0.24}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={ring1Ref}>
        <cylinderGeometry args={[4.05, 4.05, 0.24, 84, 1, true]} />
        <meshStandardMaterial
          ref={(el) => {
            ringMats.current[1] = el;
          }}
          map={textures[1].map}
          emissiveMap={textures[1].map}
          bumpMap={textures[1].bumpMap}
          bumpScale={0.03}
          metalness={0.86}
          roughness={0.24}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={ring2Ref}>
        <cylinderGeometry args={[3.6, 3.6, 0.2, 72, 1, true]} />
        <meshStandardMaterial
          ref={(el) => {
            ringMats.current[2] = el;
          }}
          map={textures[2].map}
          emissiveMap={textures[2].map}
          bumpMap={textures[2].bumpMap}
          bumpScale={0.025}
          metalness={0.88}
          roughness={0.22}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={ring3Ref}>
        <cylinderGeometry args={[3.15, 3.15, 0.16, 64, 1, true]} />
        <meshStandardMaterial
          ref={(el) => {
            ringMats.current[3] = el;
          }}
          map={textures[3].map}
          emissiveMap={textures[3].map}
          bumpMap={textures[3].bumpMap}
          bumpScale={0.02}
          metalness={0.88}
          roughness={0.2}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Multi-Layered Doctor Strange Conjured Eldritch Mandala + Flying Sparks */}
      <group ref={mandalaGroupRef}>
        {/* Rear Depth-Offset Arcane Halo */}
        <mesh position={[0, 0, -0.32]}>
          <planeGeometry args={[5.4, 5.4]} />
          <shaderMaterial
            ref={subBackMatRef}
            vertexShader={eldritchMandalaVertex}
            fragmentShader={subMandalaFragment}
            uniforms={subBackUniforms}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>

        {/* Primary Doctor Strange Tao Mandala Plane */}
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[6.9, 6.9]} />
          <shaderMaterial
            ref={mandalaMatRef}
            vertexShader={eldritchMandalaVertex}
            fragmentShader={eldritchMandalaFragment}
            uniforms={mandalaUniforms}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>

        {/* Front Depth-Offset Counter-Rotating Halo */}
        <mesh position={[0, 0, 0.34]}>
          <planeGeometry args={[4.4, 4.4]} />
          <shaderMaterial
            ref={subFrontMatRef}
            vertexShader={eldritchMandalaVertex}
            fragmentShader={subMandalaFragment}
            uniforms={subFrontUniforms}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>

        {/* GPU Swirling Tangential Sparks Emitter (480 Sling-Ring Sparks) */}
        <points geometry={sparkGeometry} frustumCulled={false}>
          <shaderMaterial
            ref={sparkMatRef}
            vertexShader={sparkVertexShader}
            fragmentShader={sparkFragmentShader}
            uniforms={sparkUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      </group>

      {/* Subtle Core Diegetic Prompt when Hovered */}
      {hovered && (
        <Html center position={[0, 5.2, 0]} zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`px-3 py-1 rounded border text-[10px] font-mono tracking-[0.2em] uppercase whitespace-nowrap backdrop-blur-md ${
              visualMode === 'siddhanta'
                ? 'bg-amber-950/80 border-amber-400/60 text-amber-200'
                : 'bg-cyan-950/80 border-cyan-400/60 text-cyan-200'
            }`}
          >
            {tesseractOpen ? 'CLICK TO COLLAPSE TESSERACT' : 'CLICK MANDALA · EXPAND TESSERACT SKILLS'}
          </div>
        </Html>
      )}
    </group>
  );
}
