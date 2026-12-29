import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { cosmosAudio } from '../audio/cosmosAudio';
import { COSMOS_NODES } from '../data/cosmosData';
import { cosmosRuntime, useCosmosStore } from '../store/useCosmosStore';

const WARP_DURATION = 1.1; // seconds

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function CameraRig() {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const activeNodeId = useCosmosStore((s) => s.activeNodeId);
  const activeZone = useCosmosStore((s) => s.activeZone);
  const tesseractOpen = useCosmosStore((s) => s.tesseractOpen);
  const warpRequestId = useCosmosStore((s) => s.warpRequestId);
  const setIsWarping = useCosmosStore((s) => s.setIsWarping);
  const setTelemetry = useCosmosStore((s) => s.setTelemetry);

  const isMobile = size.width < 768;
  const baseFov = isMobile ? 62 : 50;
  const distMultiplier = isMobile ? 1.28 : 1.0;

  const warpState = useRef({
    active: false,
    elapsed: 0,
    startPos: new THREE.Vector3(0, 7.5, 19),
    startLookAt: new THREE.Vector3(0, 0, 0),
    endPos: new THREE.Vector3(0, 7.5, 19),
    endLookAt: new THREE.Vector3(0, 0, 0),
  });

  const lastTrackedNodePos = useRef<THREE.Vector3 | null>(null);
  const telemetryClock = useRef(0);
  const tmpDelta = useMemo(() => new THREE.Vector3(), []);
  const tmpOutward = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  // Trigger 1.1s Bifrost Warp whenever warpRequestId increments
  useEffect(() => {
    if (warpRequestId === 0) return;

    const endPos = new THREE.Vector3();
    const endLookAt = new THREE.Vector3(0, 0, 0);

    if (activeNodeId) {
      const node = COSMOS_NODES.find((n) => n.id === activeNodeId);
      const livePos = cosmosRuntime.nodePositions.get(activeNodeId);
      const nodePos = livePos
        ? livePos.clone()
        : node
          ? new THREE.Vector3(
              Math.cos(node.orbitAngle) * node.orbitRadius,
              node.orbitY,
              Math.sin(node.orbitAngle) * node.orbitRadius
            )
          : new THREE.Vector3(13.5, 0, 0);

      // Compute cinematic inspection offset slightly to the right so planet sits left and HoloPanel sits right
      tmpOutward.copy(nodePos).setY(0);
      if (tmpOutward.lengthSq() < 0.01) tmpOutward.set(0, 0, 1);
      tmpOutward.normalize();
      tmpRight.crossVectors(upVec, tmpOutward).normalize();

      const inspectDist = (node ? node.scale * 5.4 + 3.4 : 9.4) * distMultiplier;
      endLookAt.copy(nodePos).addScaledVector(tmpRight, 1.55);
      endPos
        .copy(nodePos)
        .addScaledVector(tmpOutward, inspectDist)
        .addScaledVector(tmpRight, 2.5)
        .add(new THREE.Vector3(0, 1.45, 0));

      lastTrackedNodePos.current = nodePos.clone();
    } else if (activeZone === 'tesseract' || tesseractOpen) {
      endLookAt.set(0, 0, 0);
      endPos.set(0, 4.6 * distMultiplier, 16.5 * distMultiplier);
      lastTrackedNodePos.current = null;
    } else if (activeZone === 'orbit1') {
      endLookAt.set(0, 0, 0);
      endPos.set(0, 22 * distMultiplier, 36 * distMultiplier);
      lastTrackedNodePos.current = null;
    } else if (activeZone === 'orbit2') {
      endLookAt.set(0, 0, 0);
      endPos.set(26 * distMultiplier, 36 * distMultiplier, 58 * distMultiplier);
      lastTrackedNodePos.current = null;
    } else if (activeZone === 'archives') {
      const archivePos = cosmosRuntime.nodePositions.get('research-archives') ?? new THREE.Vector3(37, 8.5, 43);
      tmpOutward.copy(archivePos).setY(0).normalize();
      endLookAt.copy(archivePos);
      endPos.copy(archivePos).addScaledVector(tmpOutward, 18 * distMultiplier).add(new THREE.Vector3(0, 6.0, 0));
      lastTrackedNodePos.current = null;
    } else if (activeZone === 'dock') {
      endLookAt.set(0, -15.5, 7.5);
      endPos.set(0, -12.8, 28.0 * distMultiplier);
      lastTrackedNodePos.current = null;
    } else {
      // Default Core view
      endLookAt.set(0, 0, 0);
      endPos.set(0, 11.5 * distMultiplier, 29.0 * distMultiplier);
      lastTrackedNodePos.current = null;
    }

    warpState.current = {
      active: true,
      elapsed: 0,
      startPos: camera.position.clone(),
      startLookAt: controlsRef.current ? controlsRef.current.target.clone() : new THREE.Vector3(0, 0, 0),
      endPos,
      endLookAt,
    };

    setIsWarping(true);
    cosmosAudio.playWarp();
  }, [warpRequestId, activeNodeId, activeZone, tesseractOpen, camera, distMultiplier, setIsWarping, tmpOutward, tmpRight, upVec]);

  // Keep base FOV synced on viewport resize when not warping
  useEffect(() => {
    if (!warpState.current.active && camera instanceof THREE.PerspectiveCamera) {
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
    }
  }, [baseFov, camera]);

  useFrame((_, delta) => {
    const ws = warpState.current;
    const controls = controlsRef.current;

    if (ws.active) {
      ws.elapsed += delta;
      const t = Math.min(1, ws.elapsed / WARP_DURATION);
      const eased = easeInOutCubic(t);

      // Update live target end position if warping to a moving node
      if (activeNodeId) {
        const livePos = cosmosRuntime.nodePositions.get(activeNodeId);
        if (livePos && lastTrackedNodePos.current) {
          tmpDelta.copy(livePos).sub(lastTrackedNodePos.current);
          ws.endPos.add(tmpDelta);
          ws.endLookAt.add(tmpDelta);
          lastTrackedNodePos.current.copy(livePos);
        }
      }

      camera.position.lerpVectors(ws.startPos, ws.endPos, eased);

      if (controls) {
        controls.target.lerpVectors(ws.startLookAt, ws.endLookAt, eased);
        controls.update();
      } else {
        camera.lookAt(ws.endLookAt);
      }

      const warpPulse = Math.sin(t * Math.PI);
      cosmosRuntime.warpIntensity = warpPulse;

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = baseFov + warpPulse * 28;
        camera.updateProjectionMatrix();
      }

      if (t >= 1) {
        ws.active = false;
        cosmosRuntime.warpIntensity = 0;
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = baseFov;
          camera.updateProjectionMatrix();
        }
        setIsWarping(false);
      }
    } else {
      cosmosRuntime.warpIntensity = THREE.MathUtils.lerp(cosmosRuntime.warpIntensity, 0, Math.min(1, delta * 8));

      // Gently co-orbit with focused celestial node while allowing free OrbitControls inspection
      if (activeNodeId && controls) {
        const livePos = cosmosRuntime.nodePositions.get(activeNodeId);
        if (livePos) {
          if (lastTrackedNodePos.current) {
            tmpDelta.copy(livePos).sub(lastTrackedNodePos.current);
            camera.position.add(tmpDelta);
            controls.target.add(tmpDelta);
          }
          lastTrackedNodePos.current = livePos.clone();
        }
      }
    }

    // Throttled HUD spatial telemetry update (~5 Hz)
    telemetryClock.current += delta;
    if (telemetryClock.current > 0.2) {
      telemetryClock.current = 0;
      const p = camera.position;
      const r = p.length();
      const decDeg = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(p.y / Math.max(r, 0.001), -1, 1)));
      const raRad = (Math.atan2(p.z, p.x) + Math.PI * 2) % (Math.PI * 2);
      const raHoursTotal = (raRad / (Math.PI * 2)) * 24;
      const raH = Math.floor(raHoursTotal);
      const raM = Math.floor((raHoursTotal - raH) * 60);

      const decSign = decDeg >= 0 ? '+' : '-';
      const absDec = Math.abs(decDeg);
      const decD = Math.floor(absDec);
      const decMin = Math.floor((absDec - decD) * 60);

      const sectorMap: Record<string, string> = {
        core: 'SURYA CORE',
        orbit1: 'ORBIT I · FLAGSHIPS',
        orbit2: 'ORBIT II · DATA & LABS',
        archives: 'DEEP SPACE · ARCHIVES',
        tesseract: 'TESSERACT MATRIX',
        dock: 'BIFROST DOCK',
      };

      const activeNode = activeNodeId ? COSMOS_NODES.find((n) => n.id === activeNodeId) : null;

      setTelemetry({
        ra: `${String(raH).padStart(2, '0')}h ${String(raM).padStart(2, '0')}m`,
        dec: `${decSign}${String(decD).padStart(2, '0')}° ${String(decMin).padStart(2, '0')}′`,
        dist: `${r.toFixed(1)} AU`,
        sector: activeNode ? activeNode.shortLabel : sectorMap[activeZone] ?? 'COSMOS',
      });
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      enablePan={false}
      minDistance={2.4}
      maxDistance={130}
      rotateSpeed={0.68}
      zoomSpeed={0.85}
    />
  );
}
