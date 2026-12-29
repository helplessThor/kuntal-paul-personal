import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { ArrowRight, ExternalLink, RotateCcw, Sparkles, Star } from 'lucide-react';
import * as THREE from 'three';
import { cosmosAudio } from '../audio/cosmosAudio';
import { COSMOS_NODES } from '../data/cosmosData';
import { formatRelativeDate } from '../services/github';
import { cosmosRuntime, useCosmosStore } from '../store/useCosmosStore';

export function HoloProjectPanel() {
  const activeNodeId = useCosmosStore((s) => s.activeNodeId);
  const isWarping = useCosmosStore((s) => s.isWarping);
  const visualMode = useCosmosStore((s) => s.visualMode);
  const githubRepos = useCosmosStore((s) => s.githubRepos);
  const githubStatus = useCosmosStore((s) => s.githubStatus);
  const warpToNode = useCosmosStore((s) => s.warpToNode);
  const returnToCore = useCosmosStore((s) => s.returnToCore);

  const anchorRef = useRef<THREE.Group>(null);
  const [zoomedClose, setZoomedClose] = useState(false);
  const zoomedCloseRef = useRef(false);
  const tmpOutward = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  const node = useMemo(
    () => (activeNodeId ? COSMOS_NODES.find((n) => n.id === activeNodeId) ?? null : null),
    [activeNodeId]
  );

  useFrame((state) => {
    if (!anchorRef.current || !node) return;
    const nodePos = cosmosRuntime.nodePositions.get(node.id);
    if (!nodePos) return;

    tmpOutward.copy(nodePos).setY(0);
    if (tmpOutward.lengthSq() < 0.01) tmpOutward.set(0, 0, 1);
    tmpOutward.normalize();
    tmpRight.crossVectors(upVec, tmpOutward).normalize();

    const floatY = Math.sin(state.clock.elapsedTime * 1.8) * 0.14;
    const lateralOffset = node.scale * 2.25 + 1.55;

    anchorRef.current.position
      .copy(nodePos)
      .addScaledVector(tmpRight, lateralOffset)
      .add(new THREE.Vector3(0, 0.05 + floatY, 0));

    // Auto-hide 3D HoloPanel when user zooms in close to inspect planet surface & 3D ring rocks
    const distToPlanet = state.camera.position.distanceTo(nodePos);
    const shouldHide = distToPlanet < node.scale * 4.6;
    if (shouldHide !== zoomedCloseRef.current) {
      zoomedCloseRef.current = shouldHide;
      setZoomedClose(shouldHide);
    }
  });

  if (!node || isWarping || zoomedClose) return null;

  const repoMetric = node.repoName ? githubRepos[node.repoName.toLowerCase()] : undefined;
  const isSiddhanta = visualMode === 'siddhanta';

  const handleNextOrbit = () => {
    cosmosAudio.playClick();
    const idx = COSMOS_NODES.findIndex((n) => n.id === node.id);
    const next = COSMOS_NODES[(idx + 1) % COSMOS_NODES.length];
    warpToNode(next.id);
  };

  const handleReturnCore = () => {
    cosmosAudio.playClick();
    returnToCore();
  };

  return (
    <group ref={anchorRef}>
      <Html
        transform
        sprite
        distanceFactor={8.2}
        zIndexRange={[22, 0]}
      >
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`relative w-[360px] sm:w-[400px] p-4 rounded-lg border backdrop-blur-xl holo-scanlines transition-colors duration-500 ${
            isSiddhanta
              ? 'bg-[#09070d]/85 border-amber-400/50 text-amber-50 shadow-[0_0_32px_rgba(255,184,77,0.28)]'
              : 'bg-[#040c18]/85 border-cyan-400/55 text-cyan-50 shadow-[0_0_32px_rgba(0,229,255,0.28)]'
          }`}
        >
          {/* Glowing Stark / Eldritch Corner Brackets */}
          <span className={`holo-bracket-tl ${isSiddhanta ? 'text-amber-400' : 'text-cyan-400'}`} />
          <span className={`holo-bracket-tr ${isSiddhanta ? 'text-amber-400' : 'text-cyan-400'}`} />
          <span className={`holo-bracket-bl ${isSiddhanta ? 'text-amber-400' : 'text-cyan-400'}`} />
          <span className={`holo-bracket-br ${isSiddhanta ? 'text-amber-400' : 'text-cyan-400'}`} />

          {/* Header Category & Badge */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span
              className={`text-[10px] font-mono tracking-[0.2em] uppercase ${
                isSiddhanta ? 'text-amber-300/90' : 'text-cyan-300/90'
              }`}
            >
              {node.category}
            </span>
            {node.badge && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider border ${
                  isSiddhanta
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                    : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" />
                {node.badge}
              </span>
            )}
          </div>

          {/* Title & Subtitle */}
          <h2 className="text-xl font-display font-bold tracking-wide text-white leading-tight">
            {node.name}
          </h2>
          <p
            className={`text-xs font-mono mt-0.5 mb-2.5 ${
              isSiddhanta ? 'text-amber-200/80' : 'text-cyan-200/80'
            }`}
          >
            {node.subtitle}
          </p>

          {/* Live GitHub Telemetry Row (only shown when repo is publicly returned by GitHub API) */}
          {repoMetric && (
            <div
              className={`flex flex-wrap items-center gap-2.5 px-2.5 py-1.5 mb-2.5 rounded border text-[10px] font-mono ${
                isSiddhanta
                  ? 'bg-amber-950/35 border-amber-500/25 text-amber-100'
                  : 'bg-cyan-950/35 border-cyan-500/25 text-cyan-100'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <Star className="w-3 h-3 text-amber-300" />
                {repoMetric.stars}
              </span>
              <span className="opacity-40">|</span>
              <span>{repoMetric.language ?? node.fallbackLanguage ?? 'Multi-Stack'}</span>
              <span className="opacity-40">|</span>
              <span>{formatRelativeDate(repoMetric.updatedAt)}</span>
              <span
                className={`ml-auto px-1.5 py-0.5 rounded text-[8px] uppercase tracking-widest ${
                  githubStatus === 'live' || githubStatus === 'cached'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-white/70'
                }`}
              >
                {githubStatus === 'live' ? 'LIVE API' : 'CACHED'}
              </span>
            </div>
          )}

          {/* Description */}
          <p className="text-xs leading-relaxed text-slate-200/90 mb-2.5">
            {node.description}
          </p>

          {/* Impact Highlights */}
          <ul className="space-y-1 mb-3">
            {node.highlights.map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-200/85">
                <span className={isSiddhanta ? 'text-amber-400 mt-0.5' : 'text-cyan-400 mt-0.5'}>▸</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Tech Stack Pills */}
          <div className="flex flex-wrap gap-1.5 mb-3.5">
            {node.tech.map((t) => (
              <span
                key={t}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                  isSiddhanta
                    ? 'bg-amber-500/10 border-amber-400/30 text-amber-100'
                    : 'bg-cyan-500/10 border-cyan-400/30 text-cyan-100'
                }`}
              >
                {t}
              </span>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
            {node.liveUrl && (
              <a
                href={node.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => cosmosAudio.playClick()}
                className={`col-span-2 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-mono font-semibold uppercase tracking-wider transition-all ${
                  isSiddhanta
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                }`}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Launch Live
              </a>
            )}
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleNextOrbit}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-mono uppercase tracking-wider border border-white/20 text-white/90 hover:bg-white/10 transition-all"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              Next Orbit
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleReturnCore}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-mono uppercase tracking-wider border border-white/20 text-white/90 hover:bg-white/10 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Return Core
            </button>
          </div>
        </div>
      </Html>
    </group>
  );
}
