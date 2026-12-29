import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { cosmosRuntime } from '../store/useCosmosStore';

const STAR_COUNT = 8000;
const DUST_COUNT = 2800;

const starVertexShader = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSpike;

  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uThemeBlend;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSpike;

  void main() {
    vec3 pos = position;
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vec4 clipPos = projectionMatrix * mvPosition;

    // Subtle cursor gravity lens distortion in NDC
    vec2 ndc = clipPos.xy / max(clipPos.w, 0.001);
    vec2 delta = ndc - uPointer;
    float d2 = dot(delta, delta);
    float pull = exp(-d2 * 5.2) * 0.6;
    pos.xy -= normalize(delta + vec2(0.0001)) * pull * (0.35 + 0.65 * sin(aPhase));

    mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.72 + 0.28 * sin(uTime * 1.9 + aPhase * 6.2831);
    vTwinkle = twinkle;
    vSpike = aSpike;

    vec3 starkTint = mix(vec3(0.58, 0.9, 1.0), vec3(0.88, 0.97, 1.0), 0.5);
    vColor = mix(aColor, mix(aColor, starkTint, 0.48), uThemeBlend);

    float distScale = 235.0 / max(-mvPosition.z, 1.0);
    float spikeBoost = mix(1.0, 2.35, aSpike);
    gl_PointSize = clamp(aSize * distScale * twinkle * spikeBoost, 1.2, 22.0);
  }
`;

const starFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSpike;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;

    // Bright photosphere core + soft atmospheric halo
    float core = exp(-r * 13.0);
    float halo = pow(max(1.0 - r * 2.0, 0.0), 2.8) * 0.65;

    // Realistic 4-point Hubble/JWST optical diffraction spikes on brightest stars
    float spikeX = exp(-abs(c.y) * 46.0) * exp(-abs(c.x) * 6.5);
    float spikeY = exp(-abs(c.x) * 46.0) * exp(-abs(c.y) * 6.5);
    float spikes = (spikeX + spikeY) * vSpike * 0.85;

    float brightness = core * 1.65 + halo + spikes;
    vec3 col = vColor * brightness * (1.05 + 0.45 * vTwinkle);
    float alpha = clamp(brightness, 0.0, 1.0) * smoothstep(0.5, 0.42, r);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Volumetric drifting cosmic dust & glowing ember particles throughout the solar system
const dustVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;

  uniform float uTime;
  uniform float uThemeBlend;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float angle = uTime * (0.015 + 0.01 * sin(aPhase * 12.0));
    float c = cos(angle);
    float s = sin(angle);
    vec3 pos = vec3(
      position.x * c - position.z * s,
      position.y + sin(uTime * 0.45 + aPhase * 6.2831) * 0.55,
      position.x * s + position.z * c
    );

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(-mvPos.z, 1.0);
    gl_PointSize = clamp(aSize * (130.0 / dist), 1.0, 9.0);

    float fade = smoothstep(4.0, 14.0, dist) * smoothstep(78.0, 26.0, dist);
    vAlpha = fade * (0.25 + 0.35 * sin(uTime * 1.2 + aPhase * 6.2831));

    vec3 sidDust = mix(vec3(1.0, 0.68, 0.25), vec3(0.95, 0.42, 0.14), fract(aPhase * 3.7));
    vec3 starkDust = mix(vec3(0.0, 0.88, 1.0), vec3(0.45, 0.78, 1.0), fract(aPhase * 3.7));
    vColor = mix(sidDust, starkDust, uThemeBlend);
  }
`;

const dustFragmentShader = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float glow = pow(max(1.0 - r * 2.0, 0.0), 2.4);
    gl_FragColor = vec4(vColor * 1.35, glow * vAlpha);
  }
`;

const nebulaVertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const nebulaFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uThemeBlend;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec3(0.17, 0.31, 0.11);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    // Tilted Milky Way Galactic Plane + dark interstellar dust lanes
    float galLat = d.y * 0.88 + d.x * 0.35 + sin(d.z * 2.4) * 0.16;
    float galacticBand = exp(-abs(galLat) * 4.2);

    float n1 = fbm(d * 2.8 + vec3(uTime * 0.008, 0.0, -uTime * 0.006));
    float n2 = fbm(d * 6.2 - vec3(0.0, uTime * 0.007, uTime * 0.01));
    float darkLane = smoothstep(0.46, 0.72, fbm(d * 8.5 + vec3(1.4))) * galacticBand * 0.62;

    float emission = smoothstep(0.30, 0.86, n1 * 0.68 + n2 * 0.42) * (0.28 + 0.95 * galacticBand);
    float hotCloud = pow(max(emission, 0.0), 2.1);

    // SIDDHANTA: Deep astrophotography void + violet-rose H-alpha + Surya gold dust clouds
    vec3 sidBase = vec3(0.006, 0.008, 0.022);
    vec3 sidNeb = vec3(0.14, 0.045, 0.18);
    vec3 sidGold = vec3(0.56, 0.24, 0.06);
    vec3 sidCol = sidBase + sidNeb * emission * 0.95 + sidGold * hotCloud * 0.9;
    sidCol *= (1.0 - darkLane);

    // STARK: Deep obsidian sapphire + cyan-blue ionized emission nebula
    vec3 starkBase = vec3(0.004, 0.010, 0.028);
    vec3 starkNeb = vec3(0.02, 0.13, 0.28);
    vec3 starkCyan = vec3(0.05, 0.42, 0.62);
    vec3 starkCol = starkBase + starkNeb * emission * 0.95 + starkCyan * hotCloud * 0.82;
    starkCol *= (1.0 - darkLane);

    vec3 col = mix(sidCol, starkCol, uThemeBlend);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function CosmosBackdrop() {
  const starMatRef = useRef<THREE.ShaderMaterial>(null);
  const dustMatRef = useRef<THREE.ShaderMaterial>(null);
  const nebulaMatRef = useRef<THREE.ShaderMaterial>(null);
  const nakshatraMatRef = useRef<THREE.LineBasicMaterial>(null);
  const starkGridMatRef = useRef<THREE.LineBasicMaterial>(null);
  const nakshatraGroupRef = useRef<THREE.Group>(null);
  const starkGridRef = useRef<THREE.LineSegments>(null);

  // 8,000-star astrophotography GPU BufferGeometry (with diffraction spikes on brightest 6%)
  const starGeometry = useMemo(() => {
    const positions = new Float32Array(STAR_COUNT * 3);
    const colors = new Float32Array(STAR_COUNT * 3);
    const sizes = new Float32Array(STAR_COUNT);
    const phases = new Float32Array(STAR_COUNT);
    const spikes = new Float32Array(STAR_COUNT);

    // Accurate blackbody stellar temperature palette (O, B, A, F, G, K, M)
    const palette = [
      new THREE.Color('#9bb8ff'),
      new THREE.Color('#cad7ff'),
      new THREE.Color('#f8f7ff'),
      new THREE.Color('#fff4ea'),
      new THREE.Color('#ffd2a1'),
      new THREE.Color('#ffad66'),
    ];

    for (let i = 0; i < STAR_COUNT; i++) {
      const r = 48 + Math.random() * 102;
      const theta = Math.random() * Math.PI * 2;
      // Bias 35% of stars toward the tilted galactic band for authentic Milky Way density
      const inBand = Math.random() < 0.35;
      const u = inBand ? (Math.random() - 0.5) * 0.42 : Math.random() * 2 - 1;
      const phi = Math.acos(THREE.MathUtils.clamp(u, -1, 1));

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      const brightRoll = Math.random();
      const isHeroStar = brightRoll > 0.94;
      sizes[i] = isHeroStar ? 2.4 + Math.random() * 2.2 : 0.7 + Math.pow(Math.random(), 3) * 2.4;
      spikes[i] = isHeroStar ? 1.0 : 0.0;
      phases[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpike', new THREE.BufferAttribute(spikes, 1));
    return geo;
  }, []);

  // 2,800 drifting volumetric cosmic dust & ember particles throughout the ecliptic plane
  const dustGeometry = useMemo(() => {
    const positions = new Float32Array(DUST_COUNT * 3);
    const sizes = new Float32Array(DUST_COUNT);
    const phases = new Float32Array(DUST_COUNT);

    for (let i = 0; i < DUST_COUNT; i++) {
      const r = 7 + Math.random() * 50;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 24 * (0.4 + 0.6 * (r / 57));

      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;

      sizes[i] = 0.7 + Math.pow(Math.random(), 2.2) * 2.6;
      phases[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }, []);

  // 27 stylized Vedic Nakshatra constellation star arcs
  const nakshatraGeometry = useMemo(() => {
    const verts: number[] = [];
    const radius = 82;
    const count = 27;

    for (let n = 0; n < count; n++) {
      const baseLon = (n / count) * Math.PI * 2;
      const baseLat = Math.sin(n * 1.37) * 0.48;
      const pts: THREE.Vector3[] = [];

      for (let s = 0; s < 4; s++) {
        const lon = baseLon + s * 0.055 + Math.sin(n * 3.1 + s) * 0.025;
        const lat = baseLat + Math.cos(n * 2.3 + s * 1.7) * 0.09;
        pts.push(
          new THREE.Vector3(
            radius * Math.cos(lat) * Math.cos(lon),
            radius * Math.sin(lat),
            radius * Math.cos(lat) * Math.sin(lon)
          )
        );
      }

      for (let s = 0; s < pts.length - 1; s++) {
        verts.push(pts[s].x, pts[s].y, pts[s].z, pts[s + 1].x, pts[s + 1].y, pts[s + 1].z);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    return geo;
  }, []);

  // Stark spherical coordinate grid
  const starkGridGeometry = useMemo(() => {
    const verts: number[] = [];
    const radius = 78;
    const latLines = 8;
    const lonLines = 18;
    const segs = 48;

    for (let i = 1; i < latLines; i++) {
      const lat = (i / latLines - 0.5) * Math.PI;
      const y = radius * Math.sin(lat);
      const r = radius * Math.cos(lat);
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        verts.push(Math.cos(a0) * r, y, Math.sin(a0) * r, Math.cos(a1) * r, y, Math.sin(a1) * r);
      }
    }

    for (let j = 0; j < lonLines; j++) {
      const lon = (j / lonLines) * Math.PI * 2;
      for (let s = 0; s < segs; s++) {
        const lat0 = (s / segs - 0.5) * Math.PI;
        const lat1 = ((s + 1) / segs - 0.5) * Math.PI;
        verts.push(
          radius * Math.cos(lat0) * Math.cos(lon),
          radius * Math.sin(lat0),
          radius * Math.cos(lat0) * Math.sin(lon),
          radius * Math.cos(lat1) * Math.cos(lon),
          radius * Math.sin(lat1),
          radius * Math.cos(lat1) * Math.sin(lon)
        );
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    return geo;
  }, []);

  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uThemeBlend: { value: 0 },
    }),
    []
  );

  const dustUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uThemeBlend: { value: 0 },
    }),
    []
  );

  const nebulaUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uThemeBlend: { value: 0 },
    }),
    []
  );

  useEffect(() => {
    return () => {
      starGeometry.dispose();
      dustGeometry.dispose();
      nakshatraGeometry.dispose();
      starkGridGeometry.dispose();
    };
  }, [starGeometry, dustGeometry, nakshatraGeometry, starkGridGeometry]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const blend = cosmosRuntime.themeBlend;

    if (starMatRef.current) {
      starMatRef.current.uniforms.uTime.value = t;
      starMatRef.current.uniforms.uPointer.value.lerp(cosmosRuntime.pointerNdc, Math.min(1, delta * 5));
      starMatRef.current.uniforms.uThemeBlend.value = blend;
    }

    if (dustMatRef.current) {
      dustMatRef.current.uniforms.uTime.value = t;
      dustMatRef.current.uniforms.uThemeBlend.value = blend;
    }

    if (nebulaMatRef.current) {
      nebulaMatRef.current.uniforms.uTime.value = t;
      nebulaMatRef.current.uniforms.uThemeBlend.value = blend;
    }

    if (nakshatraMatRef.current) {
      nakshatraMatRef.current.opacity = Math.max(0.02, (1 - blend) * 0.36);
    }

    if (starkGridMatRef.current) {
      starkGridMatRef.current.opacity = Math.max(0.0, blend * 0.22);
    }

    if (nakshatraGroupRef.current) {
      nakshatraGroupRef.current.rotation.y += delta * 0.004;
    }
    if (starkGridRef.current) {
      starkGridRef.current.rotation.y -= delta * 0.006;
    }
  });

  return (
    <group>
      {/* Galactic Milky Way & Volumetric Nebula Dome */}
      <mesh renderOrder={-10}>
        <sphereGeometry args={[160, 48, 36]} />
        <shaderMaterial
          ref={nebulaMatRef}
          vertexShader={nebulaVertexShader}
          fragmentShader={nebulaFragmentShader}
          uniforms={nebulaUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* 8,000-Star Astrophotography Field with Diffraction Spikes */}
      <points geometry={starGeometry} frustumCulled={false}>
        <shaderMaterial
          ref={starMatRef}
          vertexShader={starVertexShader}
          fragmentShader={starFragmentShader}
          uniforms={starUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      {/* 2,800 Drifting Volumetric Cosmic Dust & Ember Particles */}
      <points geometry={dustGeometry} frustumCulled={false}>
        <shaderMaterial
          ref={dustMatRef}
          vertexShader={dustVertexShader}
          fragmentShader={dustFragmentShader}
          uniforms={dustUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      {/* Vedic Nakshatra Constellation Arcs (SIDDHANTA) */}
      <group ref={nakshatraGroupRef}>
        <lineSegments geometry={nakshatraGeometry}>
          <lineBasicMaterial
            ref={nakshatraMatRef}
            color="#ffb84d"
            transparent
            opacity={0.36}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      </group>

      {/* Cyan Spherical Coordinate Grid (STARK) */}
      <lineSegments ref={starkGridRef} geometry={starkGridGeometry}>
        <lineBasicMaterial
          ref={starkGridMatRef}
          color="#00e5ff"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}
