import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { cosmosRuntime } from '../store/useCosmosStore';

const STAR_COUNT = 8500;
const DUST_COUNT = 2200;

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
    float pull = exp(-d2 * 5.2) * 0.48;
    pos.xy -= normalize(delta + vec2(0.0001)) * pull * (0.35 + 0.65 * sin(aPhase));

    mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.78 + 0.22 * sin(uTime * 1.7 + aPhase * 6.2831);
    vTwinkle = twinkle;
    vSpike = aSpike;

    vec3 starkTint = mix(vec3(0.62, 0.9, 1.0), vec3(0.92, 0.98, 1.0), 0.55);
    vColor = mix(aColor, mix(aColor, starkTint, 0.35), uThemeBlend);

    // Razor-sharp pinpoint astrophotography sizing (no blurry snowballs)
    float distScale = 145.0 / max(-mvPosition.z, 1.0);
    float maxPt = mix(3.1, 10.5, aSpike);
    float spikeBoost = mix(1.0, 2.2, aSpike);
    gl_PointSize = clamp(aSize * distScale * twinkle * spikeBoost, 1.0, maxPt);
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

    // Crisp pinpoint photosphere core
    float core = exp(-r * 20.0);
    float halo = pow(max(1.0 - r * 2.0, 0.0), 3.6) * 0.42;

    // Delicate 4-point optical diffraction glint only on rarest 2.5% hero stars
    float spikeX = exp(-abs(c.y) * 58.0) * exp(-abs(c.x) * 7.5);
    float spikeY = exp(-abs(c.x) * 58.0) * exp(-abs(c.y) * 7.5);
    float spikes = (spikeX + spikeY) * vSpike * 0.75;

    float brightness = core * 1.85 + halo + spikes;
    vec3 col = vColor * brightness * (0.95 + 0.35 * vTwinkle);
    float alpha = clamp(brightness, 0.0, 1.0) * smoothstep(0.5, 0.42, r);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Ultra-fine drifting cosmic micro-dust for subtle 3D parallax in dark space
const dustVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;

  uniform float uTime;
  uniform float uThemeBlend;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float angle = uTime * (0.012 + 0.008 * sin(aPhase * 12.0));
    float c = cos(angle);
    float s = sin(angle);
    vec3 pos = vec3(
      position.x * c - position.z * s,
      position.y + sin(uTime * 0.4 + aPhase * 6.2831) * 0.45,
      position.x * s + position.z * c
    );

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(-mvPos.z, 1.0);
    gl_PointSize = clamp(aSize * (80.0 / dist), 0.9, 3.6);

    float fade = smoothstep(5.0, 15.0, dist) * smoothstep(72.0, 26.0, dist);
    vAlpha = fade * (0.11 + 0.14 * sin(uTime * 1.1 + aPhase * 6.2831));

    vec3 sidDust = mix(vec3(0.95, 0.72, 0.42), vec3(0.75, 0.62, 0.55), fract(aPhase * 3.7));
    vec3 starkDust = mix(vec3(0.35, 0.85, 1.0), vec3(0.65, 0.88, 1.0), fract(aPhase * 3.7));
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
    float glow = pow(max(1.0 - r * 2.0, 0.0), 2.8);
    gl_FragColor = vec4(vColor * 1.1, glow * vAlpha);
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
      p = p * 2.04 + vec3(0.17, 0.31, 0.11);
      a *= 0.5;
    }
    return v;
  }

  float nebulaPocket(vec3 d, vec3 center, float spread, float seed, float time) {
    float ang = length(d - normalize(center));
    float env = exp(-ang * ang * spread);
    if (env < 0.005) return 0.0;
    vec3 p = d * 4.2 + vec3(seed, -seed * 0.7, seed * 1.3);
    float w = fbm(p + vec3(time * 0.004, 0.0, -time * 0.003));
    float n = fbm(p * 1.65 + vec3(w * 1.35));
    return smoothstep(0.26, 0.88, n) * env;
  }

  void main() {
    vec3 d = normalize(vDir);

    // Natural diagonal Milky Way galactic band against dark obsidian vacuum
    float galLat = d.y * 0.84 + d.x * 0.42 + sin(d.z * 2.1) * 0.14;
    float galacticBand = exp(-abs(galLat) * 6.8);

    float n1 = fbm(d * 3.1 + vec3(uTime * 0.004, 0.0, -uTime * 0.003));
    float n2 = fbm(d * 6.8 - vec3(0.0, uTime * 0.004, uTime * 0.005));

    // Realistic dark interstellar dust rift carving through the Milky Way spine
    float darkRift = smoothstep(0.42, 0.74, fbm(d * 9.0 + vec3(2.1))) * exp(-abs(galLat) * 14.0) * 0.78;
    float dustCloud = smoothstep(0.32, 0.88, n1 * 0.65 + n2 * 0.45) * galacticBand;
    float coreDust = pow(max(dustCloud, 0.0), 1.9);

    // Base dark obsidian space vacuum
    vec3 col = vec3(0.002, 0.003, 0.007);

    // Milky Way spine glow
    vec3 sidMwMist = vec3(0.055, 0.045, 0.082);
    vec3 sidMwWarm = vec3(0.24, 0.125, 0.052);
    vec3 starkMwMist = vec3(0.018, 0.062, 0.125);
    vec3 starkMwGlow = vec3(0.032, 0.15, 0.25);

    vec3 mwSid = (sidMwMist * dustCloud + sidMwWarm * coreDust) * (1.0 - darkRift);
    vec3 mwStark = (starkMwMist * dustCloud + starkMwGlow * coreDust) * (1.0 - darkRift);
    col += mix(mwSid, mwStark, uThemeBlend);

    // 1. Carina Nebula (Upper-Left sky: JWST golden-ochre Cosmic Cliffs + ionized teal O-III wisps)
    float carina = nebulaPocket(d, vec3(-0.48, 0.24, -0.84), 6.2, 3.1, uTime);
    float carinaCore = pow(max(carina, 0.0), 1.8);
    vec3 carinaSid = vec3(0.06, 0.22, 0.30) * carina * 0.85 + vec3(0.52, 0.24, 0.07) * carinaCore * 1.15;
    vec3 carinaStark = vec3(0.03, 0.20, 0.38) * carina * 0.95 + vec3(0.10, 0.42, 0.56) * carinaCore;
    col += mix(carinaSid, carinaStark, uThemeBlend);

    // 2. Orion / Lagoon H-Alpha Emission Nebula (Right sky: ruby-crimson filaments + warm peach nursery core)
    float orion = nebulaPocket(d, vec3(0.52, 0.14, -0.84), 6.8, 7.4, uTime);
    float orionCore = pow(max(orion, 0.0), 2.0);
    vec3 orionSid = vec3(0.36, 0.07, 0.18) * orion * 0.95 + vec3(0.68, 0.36, 0.26) * orionCore * 1.05;
    vec3 orionStark = vec3(0.10, 0.14, 0.40) * orion * 0.9 + vec3(0.16, 0.46, 0.65) * orionCore;
    col += mix(orionSid, orionStark, uThemeBlend);

    // 3. Eagle Reflection Nebula (Lower-Back sky: deep sapphire reflection cloud + faint amber veins)
    float eagle = nebulaPocket(d, vec3(0.06, -0.34, -0.93), 5.6, 11.8, uTime);
    float eagleCore = pow(max(eagle, 0.0), 1.9);
    vec3 eagleSid = vec3(0.05, 0.14, 0.34) * eagle * 0.9 + vec3(0.42, 0.22, 0.08) * eagleCore * 0.85;
    vec3 eagleStark = vec3(0.02, 0.18, 0.38) * eagle * 0.95 + vec3(0.08, 0.38, 0.55) * eagleCore;
    col += mix(eagleSid, eagleStark, uThemeBlend);

    // 4. Helix / Veil Planetary Nebulae (Opposite hemisphere for 360-degree deep-space richness)
    float helix = nebulaPocket(d, vec3(-0.36, 0.22, 0.90), 6.5, 16.2, uTime);
    float veil = nebulaPocket(d, vec3(0.60, -0.18, 0.78), 7.2, 21.5, uTime);
    vec3 oppositeSid = (vec3(0.05, 0.28, 0.34) * helix + vec3(0.36, 0.10, 0.18) * pow(max(helix, 0.0), 2.0))
                     + (vec3(0.28, 0.12, 0.32) * veil + vec3(0.48, 0.22, 0.10) * pow(max(veil, 0.0), 1.9));
    vec3 oppositeStark = vec3(0.03, 0.24, 0.42) * (helix + veil);
    col += mix(oppositeSid, oppositeStark, uThemeBlend);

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

  // 8,500 pinpoint astrophotography stars
  const starGeometry = useMemo(() => {
    const positions = new Float32Array(STAR_COUNT * 3);
    const colors = new Float32Array(STAR_COUNT * 3);
    const sizes = new Float32Array(STAR_COUNT);
    const phases = new Float32Array(STAR_COUNT);
    const spikes = new Float32Array(STAR_COUNT);

    const palette = [
      new THREE.Color('#9bb8ff'),
      new THREE.Color('#cad7ff'),
      new THREE.Color('#f8f7ff'),
      new THREE.Color('#fff4ea'),
      new THREE.Color('#ffd2a1'),
      new THREE.Color('#ffad66'),
    ];

    for (let i = 0; i < STAR_COUNT; i++) {
      const r = 95 + Math.random() * 140;
      const theta = Math.random() * Math.PI * 2;
      // Concentrate 40% of stars near the natural diagonal Milky Way band
      const inBand = Math.random() < 0.4;
      const u = inBand ? (Math.random() - 0.5) * 0.28 : Math.random() * 2 - 1;
      const phi = Math.acos(THREE.MathUtils.clamp(u, -1, 1));

      let x = r * Math.sin(phi) * Math.cos(theta);
      let y = r * Math.cos(phi);
      const z = r * Math.sin(phi) * Math.sin(theta);

      if (inBand) {
        // Tilt the concentrated star band to align with the Milky Way dome
        const tilt = 0.46;
        const ny = y * Math.cos(tilt) - x * Math.sin(tilt);
        const nx = y * Math.sin(tilt) + x * Math.cos(tilt);
        x = nx;
        y = ny;
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      const brightRoll = Math.random();
      const isHeroStar = brightRoll > 0.975;
      sizes[i] = isHeroStar ? 1.8 + Math.random() * 1.4 : 0.65 + Math.pow(Math.random(), 3.2) * 1.5;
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

  // 2,200 ultra-fine cosmic micro-dust particles
  const dustGeometry = useMemo(() => {
    const positions = new Float32Array(DUST_COUNT * 3);
    const sizes = new Float32Array(DUST_COUNT);
    const phases = new Float32Array(DUST_COUNT);

    for (let i = 0; i < DUST_COUNT; i++) {
      const r = 12 + Math.random() * 80;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 32 * (0.4 + 0.6 * (r / 92));

      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;

      sizes[i] = 0.5 + Math.pow(Math.random(), 2.4) * 1.6;
      phases[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }, []);

  // 27 whisper-thin Vedic Nakshatra constellation filaments
  const nakshatraGeometry = useMemo(() => {
    const verts: number[] = [];
    const radius = 140;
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

  // Stark spherical coordinate grid (whisper-thin)
  const starkGridGeometry = useMemo(() => {
    const verts: number[] = [];
    const radius = 135;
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
      nakshatraMatRef.current.opacity = Math.max(0.0, (1 - blend) * 0.1);
    }

    if (starkGridMatRef.current) {
      starkGridMatRef.current.opacity = Math.max(0.0, blend * 0.09);
    }

    if (nakshatraGroupRef.current) {
      nakshatraGroupRef.current.rotation.y += delta * 0.003;
    }
    if (starkGridRef.current) {
      starkGridRef.current.rotation.y -= delta * 0.005;
    }
  });

  return (
    <group>
      {/* True Pitch-Black Deep Space & Subtle Milky Way Dome */}
      <mesh renderOrder={-10}>
        <sphereGeometry args={[260, 48, 36]} />
        <shaderMaterial
          ref={nebulaMatRef}
          vertexShader={nebulaVertexShader}
          fragmentShader={nebulaFragmentShader}
          uniforms={nebulaUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* 8,500 Pinpoint Astrophotography Stars */}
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

      {/* 2,200 Ultra-Fine Drifting Cosmic Micro-Dust */}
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

      {/* Whisper-Thin Vedic Nakshatra Filaments (SIDDHANTA) */}
      <group ref={nakshatraGroupRef}>
        <lineSegments geometry={nakshatraGeometry}>
          <lineBasicMaterial
            ref={nakshatraMatRef}
            color="#ffb84d"
            transparent
            opacity={0.1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      </group>

      {/* Whisper-Thin Spherical Astrometry Grid (STARK) */}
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
