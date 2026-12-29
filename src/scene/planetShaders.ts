import * as THREE from 'three';

export type PlanetBiome =
  | 'terrestrial-ocean'
  | 'emerald-biosphere'
  | 'gas-giant-banded'
  | 'lava-magma-world'
  | 'ice-europa'
  | 'desert-dune';

const BIOME_INDEX: Record<PlanetBiome, number> = {
  'terrestrial-ocean': 0,
  'emerald-biosphere': 1,
  'gas-giant-banded': 2,
  'lava-magma-world': 3,
  'ice-europa': 4,
  'desert-dune': 5,
};

const GLSL_NOISE_3D = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm5(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise3D(p);
      p = p * 2.04 + vec3(0.19, 0.37, 0.13);
      a *= 0.5;
    }
    return v;
  }

  float fbm4(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3D(p);
      p = p * 2.03 + vec3(0.23, 0.11, 0.31);
      a *= 0.5;
    }
    return v;
  }
`;

// ============================================================================
// 1. HYPERREALISTIC PROCEDURAL PLANET SURFACE SHADER
// ============================================================================
const PLANET_SURFACE_VERTEX = /* glsl */ `
  varying vec3 vObjPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vObjPos = normalize(position + vec3(1e-5));
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PLANET_SURFACE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform int uBiome;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uAccentColor;
  uniform float uThemeBlend;
  uniform float uHover;

  varying vec3 vObjPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  ${GLSL_NOISE_3D}

  float sampleHeight(vec3 p) {
    vec3 sp = p * 3.1 + vec3(uSeed * 7.13, uSeed * 3.71, uSeed * 5.29);
    if (uBiome == 2) {
      // Banded gas giant with turbulent zonal jets & storm vortex
      float warp = fbm4(sp * 1.4 + vec3(uTime * 0.03, 0.0, 0.0));
      float lat = p.y * 8.5 + warp * 2.4;
      return 0.5 + 0.5 * sin(lat * 3.14159) * 0.65 + (warp - 0.5) * 0.55;
    }
    float w = fbm4(sp * 0.85);
    return fbm5(sp + vec3(w * 0.9));
  }

  void main() {
    vec3 p = normalize(vObjPos + vec3(1e-5));
    float h = sampleHeight(p);

    // Finite-difference procedural bump perturbation in tangent-like space
    float eps = 0.015;
    float hx = sampleHeight(normalize(p + vec3(eps, 0.0, 0.0)));
    float hy = sampleHeight(normalize(p + vec3(0.0, eps, 0.0)));
    float hz = sampleHeight(normalize(p + vec3(0.0, 0.0, eps)));
    vec3 grad = vec3(hx - h, hy - h, hz - h) / eps;

    vec3 N = normalize(vWorldNormal - grad * (uBiome == 2 ? 0.08 : 0.34));
    // Light emanates from the central Surya-Eldritch Core at world origin (0,0,0)
    vec3 L = normalize(-vWorldPos + vec3(1e-5));
    // Minimal cosmic starlight fill so night hemispheres fall into dramatic space shadow
    vec3 L2 = normalize(vec3(0.35, 0.7, 0.5));
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(1e-5));
    vec3 H = normalize(L + V + vec3(1e-5));

    float NdotL = dot(N, L);
    float diffuse = smoothstep(-0.10, 0.85, NdotL);
    float fill = max(dot(N, L2), 0.0) * 0.032;
    float nightMask = smoothstep(0.08, -0.32, NdotL);
    float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 3.6);
    float micro = noise3D(p * 24.0 + vec3(uSeed * 4.0)) - 0.5;

    vec3 albedo = uPrimaryColor;
    vec3 emissive = vec3(0.0);
    float specStrength = 0.25;
    float specPower = 28.0;

    if (uBiome == 0) {
      // Terrestrial ocean world (SadakLive / Cloud Fleet)
      float seaLevel = 0.49;
      float oceanMask = 1.0 - smoothstep(seaLevel - 0.02, seaLevel + 0.02, h);
      vec3 deepOcean = vec3(0.02, 0.11, 0.28);
      vec3 shallowOcean = vec3(0.04, 0.32, 0.55);
      vec3 oceanCol = mix(deepOcean, shallowOcean, smoothstep(0.25, seaLevel, h));

      vec3 lowlands = uSecondaryColor;
      vec3 mountains = vec3(0.55, 0.50, 0.44);
      vec3 snow = vec3(0.92, 0.96, 1.0);
      float landElev = smoothstep(seaLevel, 0.85, h);
      vec3 landCol = mix(lowlands, mountains, smoothstep(0.2, 0.7, landElev));
      landCol = mix(landCol, snow, smoothstep(0.72, 0.92, landElev + abs(p.y) * 0.35));

      albedo = mix(landCol, oceanCol, oceanMask);
      specStrength = mix(0.12, 0.88, oceanMask);
      specPower = mix(18.0, 64.0, oceanMask);

      // Ultra-fine coastal city / road telemetry micro-clusters on dark side
      float region = smoothstep(0.54, 0.82, noise3D(p * 15.0 + vec3(uSeed * 3.0)));
      float cityDots = smoothstep(0.76, 0.94, noise3D(p * 64.0 + vec3(uSeed * 9.0))) * region;
      float coastMask = (1.0 - oceanMask) * smoothstep(0.48, 0.64, h);
      vec3 cityTint = mix(vec3(1.0, 0.72, 0.28), vec3(0.18, 0.9, 1.0), uThemeBlend);
      emissive += cityTint * cityDots * coastMask * nightMask * 1.15;
    } else if (uBiome == 1) {
      // Emerald biosphere exoplanet (BusBabu / Sovereign Jewel)
      float seaLevel = 0.47;
      float oceanMask = 1.0 - smoothstep(seaLevel - 0.02, seaLevel + 0.02, h);
      vec3 oceanCol = mix(vec3(0.012, 0.09, 0.13), uPrimaryColor * 0.62, smoothstep(0.2, seaLevel, h));
      vec3 canopyCol = mix(uPrimaryColor * 0.85, uSecondaryColor * 0.82, smoothstep(seaLevel, 0.76, h));
      vec3 peakCol = mix(uSecondaryColor * 0.85, vec3(0.88, 0.85, 0.76), smoothstep(0.74, 0.92, h));
      albedo = mix(peakCol, mix(canopyCol, oceanCol, oceanMask), 0.88) + micro * 0.04;
      specStrength = mix(0.16, 0.86, oceanMask);
      specPower = mix(22.0, 64.0, oceanMask);

      // Ultra-fine golden metropolitan transit clusters on night side (no chunky blobs)
      float metroRegion = smoothstep(0.56, 0.84, noise3D(p * 14.0 + vec3(uSeed * 2.0)));
      float metroFine = smoothstep(0.75, 0.94, noise3D(p * 62.0 + vec3(uSeed * 5.0))) * metroRegion;
      emissive += uAccentColor * metroFine * nightMask * (1.0 - oceanMask) * 1.05;
    } else if (uBiome == 2) {
      // Banded Saturn / Jupiter gas giant (Telecom DQ / Deloitte Medallion)
      vec3 sp = p * 2.5 + vec3(uSeed * 4.0);
      float swirl = fbm4(sp + vec3(uTime * 0.025, 0.0, 0.0));
      float bands = 0.5 + 0.5 * sin((p.y * 11.0 + swirl * 2.8) * 3.14159);
      float storm = exp(-length(p - normalize(vec3(0.55, -0.22, 0.78))) * 7.5);
      albedo = mix(uPrimaryColor, uSecondaryColor, bands);
      albedo = mix(albedo, uAccentColor * 0.95, smoothstep(0.35, 0.85, swirl) * 0.45);
      albedo = mix(albedo, vec3(0.98, 0.78, 0.52), storm * 0.75);
      specStrength = 0.16;
      specPower = 16.0;
    } else if (uBiome == 3) {
      // Volcanic molten magma world (F1 Analytics / Cupola Binary)
      float ridge = abs(h - 0.5) * 2.0;
      float lavaMask = 1.0 - smoothstep(0.03, 0.18, ridge);
      vec3 basalt = mix(vec3(0.06, 0.05, 0.06), vec3(0.22, 0.13, 0.10), h);
      albedo = basalt;
      float pulse = 0.85 + 0.15 * sin(uTime * 2.6 + h * 14.0);
      vec3 lavaCol = mix(vec3(1.4, 0.25, 0.02), vec3(2.0, 0.92, 0.28), lavaMask);
      emissive += lavaCol * lavaMask * pulse * (1.2 + uHover * 0.4);
      specStrength = 0.32;
      specPower = 32.0;
    } else if (uBiome == 4) {
      // Cryo-volcanic Europa ice world (VikasTracker / Pankhudi Binary)
      float crack = 1.0 - smoothstep(0.02, 0.11, abs(h - 0.52));
      vec3 iceBase = mix(uPrimaryColor, vec3(0.86, 0.95, 1.0), smoothstep(0.3, 0.8, h));
      albedo = mix(iceBase, uSecondaryColor * 0.65, crack * 0.65);
      emissive += uAccentColor * crack * (0.65 + nightMask * 0.75);
      specStrength = 0.92;
      specPower = 72.0;
    } else {
      // Ancient golden astral desert world (Research Archives)
      float dunes = fbm5(p * 7.5 + vec3(uSeed * 3.0));
      albedo = mix(uPrimaryColor, uSecondaryColor, smoothstep(0.25, 0.8, h * 0.7 + dunes * 0.3));
      float runes = smoothstep(0.76, 0.92, noise3D(p * 22.0));
      emissive += uAccentColor * runes * (0.35 + nightMask * 0.95);
      specStrength = 0.24;
      specPower = 24.0;
    }

    float spec = pow(max(dot(N, H), 0.0), specPower) * specStrength * diffuse;
    // Warm twilight terminator band
    float terminator = smoothstep(-0.22, 0.04, NdotL) * smoothstep(0.32, 0.02, NdotL);
    vec3 twilightCol = mix(vec3(1.0, 0.46, 0.16), vec3(0.18, 0.76, 1.0), uThemeBlend);

    vec3 sunColor = mix(vec3(1.0, 0.94, 0.86), vec3(0.86, 0.96, 1.0), uThemeBlend);
    vec3 lit = albedo * (diffuse * sunColor * 1.24 + fill + 0.015) + sunColor * spec;
    lit += twilightCol * terminator * 0.18;
    lit += uAccentColor * fresnel * (0.28 + diffuse * 0.65 + uHover * 0.4);
    lit += emissive;

    gl_FragColor = vec4(lit, 1.0);
  }
`;

// ============================================================================
// 2. VOLUMETRIC RAYLEIGH ATMOSPHERE HALO SHADER
// ============================================================================
const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vec3 N = normalize(vWorldNormal + vec3(1e-5));
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(1e-5));
    vec3 L = normalize(-vWorldPos + vec3(1e-5));

    // BackSide outer atmosphere sphere: viewRim = 0 at outer silhouette edge, peaks at planet horizon!
    // Raising viewRim to a power makes the glow peak tightly on the horizon and dissolve to ZERO at the outer edge.
    float viewRim = max(0.0, dot(-N, V));
    float limb = pow(viewRim, 2.8) * 2.85;
    float sunFacing = smoothstep(-0.35, 0.78, dot(N, L));
    float alpha = limb * (0.12 + 0.88 * sunFacing) * uIntensity;

    gl_FragColor = vec4(uColor * (1.05 + sunFacing * 0.65), clamp(alpha, 0.0, 0.85));
  }
`;

// ============================================================================
// 3. SWIRLING VOLUMETRIC CLOUD SHELL SHADER
// ============================================================================
const CLOUD_LAYER_VERTEX = /* glsl */ `
  varying vec3 vObjPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vObjPos = normalize(position + vec3(1e-5));
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CLOUD_LAYER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uTint;

  varying vec3 vObjPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  ${GLSL_NOISE_3D}

  void main() {
    vec3 p = normalize(vObjPos + vec3(1e-5));
    vec3 q = p * 3.6 + vec3(uTime * 0.04, uSeed * 2.1, -uTime * 0.03);
    float w = fbm4(q * 0.9);
    float c = fbm4(q + vec3(w * 1.15));
    float cloud = smoothstep(0.47, 0.78, c);
    if (cloud < 0.01) discard;

    vec3 N = normalize(vWorldNormal + vec3(1e-5));
    vec3 L = normalize(-vWorldPos + vec3(1e-5));
    float light = smoothstep(-0.22, 0.85, dot(N, L)) * 0.92 + 0.08;

    gl_FragColor = vec4(uTint * light, cloud * 0.68);
  }
`;

// ============================================================================
// 4. SATURN-STYLE PROCEDURAL DUST & ICE PLANETARY RING SHADER
// ============================================================================
const PLANETARY_RING_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PLANETARY_RING_FRAGMENT = /* glsl */ `
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uMedallionMode;
  uniform vec3 uPlanetCenter;
  uniform float uPlanetRadius;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  void main() {
    float r = length(vLocalPos.xy);
    float t = clamp((r - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.001), 0.0, 1.0);

    // Smooth inner & outer feathering
    float edge = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.88, t);

    // Multi-frequency concentric ringlets + Cassini Division gap
    float bands = 0.55 + 0.45 * sin(t * 95.0) * 0.5 + 0.35 * sin(t * 210.0 + 1.2);
    float cassini = 1.0 - smoothstep(0.56, 0.60, t) * smoothstep(0.67, 0.63, t) * 0.88;
    float encke = 1.0 - smoothstep(0.84, 0.855, t) * smoothstep(0.88, 0.865, t) * 0.72;

    vec3 col = mix(uColorA, uColorB, smoothstep(0.15, 0.85, t) * (0.5 + 0.5 * sin(t * 42.0)));

    if (uMedallionMode > 0.5) {
      // 4-tier Bronze -> Silver -> Gold -> Platinum Medallion bands
      vec3 bronze = vec3(0.85, 0.52, 0.22);
      vec3 silver = vec3(0.82, 0.88, 0.94);
      vec3 gold = vec3(1.15, 0.84, 0.22);
      vec3 platinum = vec3(0.82, 0.98, 1.25);

      if (t < 0.25) col = bronze;
      else if (t < 0.50) col = silver;
      else if (t < 0.75) col = gold;
      else col = platinum;

      // Crisp tier dividers
      float gap1 = 1.0 - smoothstep(0.23, 0.25, t) * smoothstep(0.27, 0.25, t) * 0.85;
      float gap2 = 1.0 - smoothstep(0.48, 0.50, t) * smoothstep(0.52, 0.50, t) * 0.85;
      float gap3 = 1.0 - smoothstep(0.73, 0.75, t) * smoothstep(0.77, 0.75, t) * 0.85;
      cassini = gap1 * gap2 * gap3;
    }

    // Real planetary shadow cast onto the ring behind the planet (sun at origin)
    vec3 toSun = normalize(-uPlanetCenter + vec3(1e-5));
    vec3 rel = vWorldPos - uPlanetCenter;
    float along = dot(rel, toSun);
    float perp = length(rel - toSun * along);
    float inShadow = (along < 0.0) ? smoothstep(uPlanetRadius * 0.88, uPlanetRadius * 1.08, perp) : 1.0;
    float shadowFactor = mix(0.22, 1.0, inShadow);

    float alpha = edge * clamp(bands, 0.18, 1.0) * cassini * encke * 0.78;
    if (alpha < 0.02) discard;

    gl_FragColor = vec4(col * shadowFactor * 1.15, alpha);
  }
`;

// ============================================================================
// 5. BOILING SOLAR / PULSAR PLASMA CORE SHADER
// ============================================================================
const STAR_CORONA_VERTEX = /* glsl */ `
  varying vec3 vObjPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vObjPos = normalize(position + vec3(1e-5));
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const STAR_CORONA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCoreColor;
  uniform vec3 uEdgeColor;
  uniform float uIntensity;

  varying vec3 vObjPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  ${GLSL_NOISE_3D}

  void main() {
    vec3 p = normalize(vObjPos + vec3(1e-5));
    float gran = fbm4(p * 4.8 + vec3(uTime * 0.45, -uTime * 0.3, uTime * 0.2));
    float flare = fbm4(p * 9.0 - vec3(uTime * 0.8, uTime * 0.5, 0.0));

    vec3 N = normalize(vWorldNormal + vec3(1e-5));
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(1e-5));
    float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 2.0);

    vec3 col = mix(uEdgeColor, uCoreColor, smoothstep(0.28, 0.82, gran * 0.7 + flare * 0.3));
    col += uCoreColor * fresnel * 1.1;

    gl_FragColor = vec4(col * uIntensity, 1.0);
  }
`;

// ============================================================================
// 6. RELATIVISTIC ACCRETION DISK SHADER
// ============================================================================
const ACCRETION_DISK_VERTEX = /* glsl */ `
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ACCRETION_DISK_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  uniform vec3 uInnerColor;
  uniform vec3 uOuterColor;

  varying vec3 vLocalPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    float r = length(vLocalPos.xy);
    float t = clamp((r - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.001), 0.0, 1.0);
    float a = atan(vLocalPos.y, vLocalPos.x);

    float spiral1 = 0.5 + 0.5 * sin(a * 4.0 - t * 18.0 - uTime * 3.6);
    float spiral2 = 0.5 + 0.5 * sin(a * 7.0 - t * 28.0 - uTime * 5.2 + 1.4);
    float filaments = mix(spiral1, spiral2, 0.5);

    // Blazing inner photon ring
    float photonRing = exp(-t * 11.0) * 1.8;
    float edge = smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.25, t);
    float doppler = 0.78 + 0.28 * cos(a + 0.8);

    vec3 col = mix(uInnerColor, uOuterColor, smoothstep(0.05, 0.85, t));
    col = col * (0.65 + filaments * 0.95 + photonRing) * doppler;

    float alpha = clamp((edge * (0.45 + 0.55 * filaments) + photonRing * 0.55), 0.0, 0.95);
    if (alpha < 0.02) discard;

    gl_FragColor = vec4(col * 1.35, alpha);
  }
`;

// ============================================================================
// MATERIAL FACTORIES
// ============================================================================
export function createPlanetMaterial(params: {
  biome: PlanetBiome;
  seed: number;
  primary: string;
  secondary: string;
  accent: string;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: PLANET_SURFACE_VERTEX,
    fragmentShader: PLANET_SURFACE_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: params.seed },
      uBiome: { value: BIOME_INDEX[params.biome] },
      uPrimaryColor: { value: new THREE.Color(params.primary) },
      uSecondaryColor: { value: new THREE.Color(params.secondary) },
      uAccentColor: { value: new THREE.Color(params.accent) },
      uThemeBlend: { value: 0 },
      uHover: { value: 0 },
    },
    toneMapped: false,
  });
}

export function createAtmosphereMaterial(color: string, intensity = 1.05): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: ATMOSPHERE_VERTEX,
    fragmentShader: ATMOSPHERE_FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

export function createCloudLayerMaterial(seed: number, tint = '#f1f5f9'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: CLOUD_LAYER_VERTEX,
    fragmentShader: CLOUD_LAYER_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uTint: { value: new THREE.Color(tint) },
    },
    transparent: true,
    depthWrite: false,
  });
}

export function createPlanetaryRingMaterial(params: {
  innerRadius: number;
  outerRadius: number;
  colorA: string;
  colorB: string;
  medallionMode?: boolean;
  planetRadius?: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: PLANETARY_RING_VERTEX,
    fragmentShader: PLANETARY_RING_FRAGMENT,
    uniforms: {
      uInnerRadius: { value: params.innerRadius },
      uOuterRadius: { value: params.outerRadius },
      uColorA: { value: new THREE.Color(params.colorA) },
      uColorB: { value: new THREE.Color(params.colorB) },
      uMedallionMode: { value: params.medallionMode ? 1.0 : 0.0 },
      uPlanetCenter: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetRadius: { value: params.planetRadius ?? 0.95 },
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
}

export function createStarCoreMaterial(coreColor: string, edgeColor: string, intensity = 1.65): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: STAR_CORONA_VERTEX,
    fragmentShader: STAR_CORONA_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uEdgeColor: { value: new THREE.Color(edgeColor) },
      uIntensity: { value: intensity },
    },
    toneMapped: false,
  });
}

export function createAccretionMaterial(params: {
  innerRadius: number;
  outerRadius: number;
  innerColor: string;
  outerColor: string;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: ACCRETION_DISK_VERTEX,
    fragmentShader: ACCRETION_DISK_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uInnerRadius: { value: params.innerRadius },
      uOuterRadius: { value: params.outerRadius },
      uInnerColor: { value: new THREE.Color(params.innerColor) },
      uOuterColor: { value: new THREE.Color(params.outerColor) },
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

// ============================================================================
// 7. VOLUMETRIC FEATHERED RELATIVISTIC PULSAR JET SHADER
// ============================================================================
const PULSAR_JET_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PULSAR_JET_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vec3 N = normalize(vWorldNormal + vec3(1e-5));
    vec3 V = normalize(cameraPosition - vWorldPos + vec3(1e-5));

    // Soft radial edge feathering (0 at cylinder edges, bright along center core)
    float radialSoft = pow(abs(dot(N, V)), 2.2);
    // Smooth fade out along beam length from pole to deep space
    float axialFade = smoothstep(0.0, 0.16, vUv.y) * pow(max(1.0 - vUv.y, 0.0), 1.85);
    float pulse = 0.72 + 0.28 * sin(vUv.y * 18.0 - uTime * 9.0);

    float alpha = radialSoft * axialFade * pulse * 0.78;
    if (alpha < 0.005) discard;

    vec3 col = mix(uColor, vec3(1.0, 0.98, 0.95), radialSoft * 0.55) * 1.45;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createPulsarJetMaterial(color = '#93c5fd'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: PULSAR_JET_VERTEX,
    fragmentShader: PULSAR_JET_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}
