import * as THREE from 'three';
import { create } from 'zustand';
import { COSMOS_NODES, type CosmosZone, type VisualMode } from '../data/cosmosData';
import type { RepoMetric } from '../services/github';

export interface TelemetryReadout {
  ra: string;
  dec: string;
  dist: string;
  sector: string;
}

interface CosmosState {
  visualMode: VisualMode;
  activeNodeId: string | null;
  activeZone: CosmosZone;
  tesseractOpen: boolean;
  audioEnabled: boolean;
  indexOpen: boolean;
  bootComplete: boolean;
  hoveredLabel: string | null;
  toastMessage: string | null;
  isWarping: boolean;
  warpRequestId: number;
  githubRepos: Record<string, RepoMetric>;
  githubStatus: 'idle' | 'live' | 'cached' | 'fallback';
  telemetry: TelemetryReadout;

  toggleVisualMode: () => void;
  warpToNode: (nodeId: string) => void;
  warpToZone: (zone: CosmosZone) => void;
  returnToCore: () => void;
  toggleTesseract: () => void;
  setAudioEnabled: (enabled: boolean) => void;
  setIndexOpen: (open: boolean) => void;
  setBootComplete: (complete: boolean) => void;
  setHoveredLabel: (label: string | null) => void;
  showToast: (msg: string) => void;
  setIsWarping: (warping: boolean) => void;
  setGithubData: (repos: Record<string, RepoMetric>, status: 'live' | 'cached' | 'fallback') => void;
  setTelemetry: (telemetry: TelemetryReadout) => void;
}

let toastTimer: number | undefined;

export const useCosmosStore = create<CosmosState>((set) => ({
  visualMode: 'siddhanta',
  activeNodeId: null,
  activeZone: 'core',
  tesseractOpen: false,
  audioEnabled: false,
  indexOpen: false,
  bootComplete: false,
  hoveredLabel: null,
  toastMessage: null,
  isWarping: false,
  warpRequestId: 0,
  githubRepos: {},
  githubStatus: 'idle',
  telemetry: {
    ra: '00h 00m',
    dec: '+00° 00′',
    dist: '16.5 AU',
    sector: 'SURYA CORE',
  },

  toggleVisualMode: () =>
    set((s) => ({
      visualMode: s.visualMode === 'siddhanta' ? 'stark' : 'siddhanta',
    })),

  warpToNode: (nodeId) =>
    set((s) => {
      const node = COSMOS_NODES.find((n) => n.id === nodeId);
      if (!node) return s;
      return {
        activeNodeId: nodeId,
        activeZone: node.zone,
        tesseractOpen: false,
        indexOpen: false,
        warpRequestId: s.warpRequestId + 1,
      };
    }),

  warpToZone: (zone) =>
    set((s) => ({
      activeZone: zone,
      activeNodeId: null,
      tesseractOpen: zone === 'tesseract',
      indexOpen: false,
      warpRequestId: s.warpRequestId + 1,
    })),

  returnToCore: () =>
    set((s) => ({
      activeZone: 'core',
      activeNodeId: null,
      tesseractOpen: false,
      indexOpen: false,
      warpRequestId: s.warpRequestId + 1,
    })),

  toggleTesseract: () =>
    set((s) => {
      const nextOpen = !s.tesseractOpen;
      return {
        tesseractOpen: nextOpen,
        activeZone: nextOpen ? 'tesseract' : 'core',
        activeNodeId: null,
        indexOpen: false,
        warpRequestId: s.warpRequestId + 1,
      };
    }),

  setAudioEnabled: (enabled) => set({ audioEnabled: enabled }),
  setIndexOpen: (open) => set({ indexOpen: open }),
  setBootComplete: (complete) => set({ bootComplete: complete }),
  setHoveredLabel: (label) => set({ hoveredLabel: label }),

  showToast: (msg) => {
    if (toastTimer !== undefined) {
      window.clearTimeout(toastTimer);
    }
    set({ toastMessage: msg });
    toastTimer = window.setTimeout(() => {
      set({ toastMessage: null });
    }, 3200);
  },

  setIsWarping: (warping) => set({ isWarping: warping }),
  setGithubData: (repos, status) => set({ githubRepos: repos, githubStatus: status }),
  setTelemetry: (telemetry) => set({ telemetry }),
}));

// Non-reactive shared runtime refs for 60 FPS useFrame communication without React re-renders
export const cosmosRuntime = {
  nodePositions: new Map<string, THREE.Vector3>(),
  warpIntensity: 0,
  themeBlend: 0, // 0 = Siddhanta (Gold/Amber), 1 = Stark (Hologram Cyan)
  pointerNdc: new THREE.Vector2(0, 0),
};
