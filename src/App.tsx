import { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { OWNER_PROFILE } from './data/cosmosData';
import { CosmosScene } from './scene/CosmosScene';
import { fetchGithubRepos } from './services/github';
import { useCosmosStore } from './store/useCosmosStore';
import { CockpitHUD } from './ui/CockpitHUD';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class WebGLErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'WebGL initialization error' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Cosmic Portfolio boundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return <WebGLFallbackOverlay reason={this.state.message} />;
    }
    return this.props.children;
  }
}

function WebGLFallbackOverlay({ reason }: { reason: string }) {
  return (
    <div className="w-screen h-screen bg-[#020308] text-amber-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-lg border border-amber-400/45 bg-black/80 p-6 text-center font-mono">
        <div className="text-xs tracking-[0.25em] text-amber-400 uppercase mb-2">
          WEBGL TELEMETRY INTERRUPTED
        </div>
        <h1 className="text-xl font-display font-bold text-white mb-2">
          {OWNER_PROFILE.name} — Cosmic Portfolio
        </h1>
        <p className="text-xs text-slate-300 mb-4">{reason}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded bg-amber-500 text-slate-950 text-xs font-bold uppercase tracking-widest hover:bg-amber-400"
        >
          Re-Initialize Portfolio
        </button>
        <div className="flex items-center justify-center gap-4 mt-5 text-xs text-amber-300">
          <a href={OWNER_PROFILE.github} target="_blank" rel="noopener noreferrer" className="underline">
            GitHub
          </a>
          <a href={OWNER_PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="underline">
            LinkedIn
          </a>
          <a href={`mailto:${OWNER_PROFILE.email}`} className="underline">
            Email
          </a>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [dpr, setDpr] = useState<[number, number]>([1, 2]);
  const [contextLost, setContextLost] = useState(false);
  const setGithubData = useCosmosStore((s) => s.setGithubData);

  // Live GitHub API metrics fetch (with 1h localStorage cache & clean fallback)
  useEffect(() => {
    let active = true;
    void fetchGithubRepos().then(({ repos, source }) => {
      if (active) {
        setGithubData(repos, source);
      }
    });
    return () => {
      active = false;
    };
  }, [setGithubData]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#020308]">
      {contextLost ? (
        <WebGLFallbackOverlay reason="The browser GPU context was lost. Click below to restore the 3D portfolio." />
      ) : (
        <WebGLErrorBoundary>
          <Canvas
            dpr={dpr}
            camera={{ position: [0, 11.5, 29.0], fov: 50, near: 0.1, far: 500 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
              canvas.addEventListener('webglcontextrestored', () => {
                setContextLost(false);
              });
            }}
          >
            <color attach="background" args={['#010103']} />
            <CosmosScene onDprChange={setDpr} />
          </Canvas>
        </WebGLErrorBoundary>
      )}

      <CockpitHUD />
    </div>
  );
}
