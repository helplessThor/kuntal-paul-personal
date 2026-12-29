import { useEffect } from 'react';
import {
  Compass,
  Cpu,
  List,
  Orbit,
  Radio,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { cosmosAudio } from '../audio/cosmosAudio';
import {
  BIFROST_PORTALS,
  COSMOS_NODES,
  OWNER_PROFILE,
  type CosmosZone,
} from '../data/cosmosData';
import { useCosmosStore } from '../store/useCosmosStore';

const NAV_ZONES: Array<{ id: CosmosZone; label: string }> = [
  { id: 'core', label: 'CORE' },
  { id: 'orbit1', label: 'ORBIT I' },
  { id: 'orbit2', label: 'ORBIT II' },
  { id: 'archives', label: 'ARCHIVES' },
  { id: 'tesseract', label: 'TESSERACT' },
  { id: 'dock', label: 'BIFROST DOCK' },
];

export function CockpitHUD() {
  const visualMode = useCosmosStore((s) => s.visualMode);
  const activeZone = useCosmosStore((s) => s.activeZone);
  const activeNodeId = useCosmosStore((s) => s.activeNodeId);
  const audioEnabled = useCosmosStore((s) => s.audioEnabled);
  const indexOpen = useCosmosStore((s) => s.indexOpen);
  const bootComplete = useCosmosStore((s) => s.bootComplete);
  const hoveredLabel = useCosmosStore((s) => s.hoveredLabel);
  const toastMessage = useCosmosStore((s) => s.toastMessage);
  const telemetry = useCosmosStore((s) => s.telemetry);
  const githubRepos = useCosmosStore((s) => s.githubRepos);

  const toggleVisualMode = useCosmosStore((s) => s.toggleVisualMode);
  const warpToZone = useCosmosStore((s) => s.warpToZone);
  const warpToNode = useCosmosStore((s) => s.warpToNode);
  const returnToCore = useCosmosStore((s) => s.returnToCore);
  const setAudioEnabled = useCosmosStore((s) => s.setAudioEnabled);
  const setIndexOpen = useCosmosStore((s) => s.setIndexOpen);
  const setBootComplete = useCosmosStore((s) => s.setBootComplete);
  const showToast = useCosmosStore((s) => s.showToast);

  const isSiddhanta = visualMode === 'siddhanta';

  // 1.8s non-blocking cosmic boot sequence dissolve
  useEffect(() => {
    const id = window.setTimeout(() => setBootComplete(true), 1800);
    return () => window.clearTimeout(id);
  }, [setBootComplete]);

  // Keyboard shortcuts: Escape -> return/close, M -> toggle SIDDHANTA/STARK
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (useCosmosStore.getState().indexOpen) {
          setIndexOpen(false);
        } else if (useCosmosStore.getState().activeNodeId || useCosmosStore.getState().tesseractOpen) {
          returnToCore();
        }
      } else if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        toggleVisualMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [returnToCore, setIndexOpen, toggleVisualMode]);

  const handleToggleAudio = () => {
    if (audioEnabled) {
      cosmosAudio.disable();
      setAudioEnabled(false);
    } else {
      cosmosAudio.enable();
      cosmosAudio.playClick();
      setAudioEnabled(true);
    }
  };

  const handleToggleMode = () => {
    cosmosAudio.playClick();
    toggleVisualMode();
  };

  const handleZoneClick = (zone: CosmosZone) => {
    cosmosAudio.playClick();
    if (zone === 'core') {
      returnToCore();
    } else {
      warpToZone(zone);
    }
  };

  const accentBorder = isSiddhanta ? 'border-amber-400/40' : 'border-cyan-400/45';
  const accentText = isSiddhanta ? 'text-amber-300' : 'text-cyan-300';
  const accentPill = isSiddhanta
    ? 'bg-amber-500/20 border-amber-400/70 text-amber-100'
    : 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100';

  return (
    <div className="fixed inset-0 pointer-events-none z-30 flex flex-col justify-between p-3 sm:p-5">
      {/* Opening 1.8s Non-Blocking Cosmic Boot Sequence */}
      <div
        className={`fixed inset-0 pointer-events-none flex items-center justify-center transition-opacity duration-700 ${
          bootComplete ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="px-6 py-3 rounded-lg bg-black/75 border border-amber-400/45 backdrop-blur-md text-center shadow-[0_0_40px_rgba(255,184,77,0.28)]">
          <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-mono tracking-[0.28em] uppercase">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            INITIALIZING SURYA-SIDDHANTA TELEMETRY...
          </div>
          <div className="text-[10px] font-mono text-amber-100/65 tracking-[0.22em] mt-1">
            COSMIC PORTFOLIO · {OWNER_PROFILE.name.toUpperCase()}
          </div>
        </div>
      </div>

      {/* TOP BAR: Telemetry (Left) + Mode/Audio/Reset (Right) */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Minimal Spatial Telemetry Readout */}
        <div
          className={`px-3 py-2 rounded-md bg-black/45 backdrop-blur-md border ${accentBorder} transition-colors duration-500`}
        >
          <div className="flex items-center gap-2">
            <Compass className={`w-3.5 h-3.5 ${accentText}`} />
            <span className="text-[11px] sm:text-xs font-mono font-semibold tracking-[0.2em] text-white">
              KUNTAL PAUL <span className="opacity-45">//</span> COSMIC PORTFOLIO
            </span>
          </div>
          <div className="hidden sm:block text-[10px] font-mono text-slate-300/80 mt-0.5 tracking-wider">
            {OWNER_PROFILE.experienceSummary} · {OWNER_PROFILE.location}
          </div>
          <div className="flex items-center gap-3 mt-1 text-[10px] font-mono tabular-nums text-slate-300/90">
            <span>
              <span className="opacity-50">RA</span> {telemetry.ra}
            </span>
            <span>
              <span className="opacity-50">DEC</span> {telemetry.dec}
            </span>
            <span>
              <span className="opacity-50">R</span> {telemetry.dist}
            </span>
            <span className={`font-semibold ${accentText}`}>{telemetry.sector}</span>
          </div>
        </div>

        {/* Top-Right Diegetic Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleMode}
            title="Toggle Dual-Reality Theme (Shortcut: M)"
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md border backdrop-blur-md text-[10px] sm:text-[11px] font-mono tracking-[0.18em] uppercase transition-all ${
              isSiddhanta
                ? 'bg-amber-950/60 border-amber-400/55 text-amber-200 hover:bg-amber-900/60'
                : 'bg-cyan-950/60 border-cyan-400/60 text-cyan-200 hover:bg-cyan-900/60'
            }`}
          >
            {isSiddhanta ? <Sparkles className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5" />}
            <span>{isSiddhanta ? 'SIDDHANTA' : 'STARK'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAudio}
            title="Toggle Procedural Cosmic Synth"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border backdrop-blur-md text-[10px] sm:text-[11px] font-mono tracking-[0.16em] uppercase transition-all ${
              audioEnabled
                ? accentPill
                : 'bg-black/50 border-white/20 text-slate-300 hover:border-white/40 hover:text-white'
            }`}
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{audioEnabled ? 'AUDIO ON' : 'AUDIO'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              cosmosAudio.playClick();
              returnToCore();
            }}
            title="Free Roam / Reset to Core (Esc)"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border bg-black/50 border-white/20 text-slate-200 hover:border-white/45 hover:text-white backdrop-blur-md text-[10px] sm:text-[11px] font-mono tracking-[0.16em] uppercase transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">RESET CORE</span>
          </button>
        </div>
      </div>

      {/* CENTER-BOTTOM STATUS + COMPACT WARP DIAL */}
      <div className="flex flex-col items-center gap-2">
        {/* Hover Telemetry Hint or Toast */}
        {(toastMessage || hoveredLabel) && (
          <div
            className={`px-3 py-1 rounded-full border backdrop-blur-md text-[10px] font-mono tracking-[0.18em] uppercase ${
              toastMessage
                ? 'bg-emerald-950/80 border-emerald-400/60 text-emerald-200'
                : `bg-black/65 ${accentBorder} ${accentText}`
            }`}
          >
            {toastMessage ?? hoveredLabel}
          </div>
        )}

        {/* Bottom-Center Compact Arc Navigation Dial */}
        <div
          className={`pointer-events-auto flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 px-2.5 py-1.5 rounded-full bg-black/60 backdrop-blur-xl border ${accentBorder} shadow-[0_0_25px_rgba(0,0,0,0.6)]`}
        >
          {NAV_ZONES.map((z) => {
            const active = activeZone === z.id && !activeNodeId;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => handleZoneClick(z.id)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono tracking-[0.16em] uppercase transition-all border ${
                  active
                    ? accentPill
                    : 'border-transparent text-slate-300/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {z.label}
              </button>
            );
          })}

          <span className="h-4 w-px bg-white/15 mx-0.5 hidden sm:inline-block" />

          <button
            type="button"
            onClick={() => {
              cosmosAudio.playClick();
              setIndexOpen(!indexOpen);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono tracking-[0.16em] uppercase transition-all border ${
              indexOpen
                ? accentPill
                : 'border-white/20 text-white/90 hover:bg-white/10'
            }`}
          >
            <List className="w-3 h-3" />
            <span>INDEX</span>
          </button>
        </div>
      </div>

      {/* CONSTELLATION INDEX HOLOGRAPHIC DRAWER (1-Click Jump List) */}
      {indexOpen && (
        <div className="pointer-events-auto fixed right-3 sm:right-5 top-16 bottom-20 w-[300px] sm:w-[340px] z-40 flex flex-col rounded-lg bg-[#050812]/90 border backdrop-blur-xl holo-scanlines overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.75)] border-white/20">
          <div className={`flex items-center justify-between px-3.5 py-2.5 border-b ${accentBorder}`}>
            <div className="flex items-center gap-2">
              <Orbit className={`w-4 h-4 ${accentText}`} />
              <span className="text-xs font-mono font-semibold tracking-[0.2em] uppercase text-white">
                CONSTELLATION INDEX
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIndexOpen(false)}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10"
              aria-label="Close Constellation Index"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3.5">
            {(
              [
                { key: 'orbit1', title: 'ORBIT I · FLAGSHIP SYSTEMS' },
                { key: 'orbit2', title: 'ORBIT II · DATA ENGINES & LABS' },
                { key: 'archives', title: 'DEEP SPACE · ARCHIVES & HONORS' },
              ] as const
            ).map((group) => (
              <div key={group.key}>
                <div className={`text-[9px] font-mono tracking-[0.22em] uppercase mb-1.5 ${accentText}`}>
                  {group.title}
                </div>
                <div className="space-y-1">
                  {COSMOS_NODES.filter((n) => n.zone === group.key).map((node) => {
                    const metric = node.repoName ? githubRepos[node.repoName.toLowerCase()] : undefined;
                    const isSelected = activeNodeId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          cosmosAudio.playClick();
                          warpToNode(node.id);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded border transition-all ${
                          isSelected
                            ? accentPill
                            : 'bg-white/[0.03] border-white/10 hover:border-white/30 hover:bg-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-white">
                            {node.name}
                          </span>
                          {metric && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-amber-300">
                              <Star className="w-2.5 h-2.5" />
                              {metric.stars}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-300/75 truncate mt-0.5">
                          {node.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Quick Bifrost Portals */}
            <div>
              <div className={`text-[9px] font-mono tracking-[0.22em] uppercase mb-1.5 ${accentText}`}>
                BIFROST DOCK PORTALS
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BIFROST_PORTALS.map((portal) => (
                  <button
                    key={portal.id}
                    type="button"
                    onClick={() => {
                      cosmosAudio.playClick();
                      if (portal.action === 'url') {
                        window.open(portal.target, '_blank', 'noopener,noreferrer');
                      } else if (portal.action === 'email') {
                        if (navigator.clipboard?.writeText) {
                          void navigator.clipboard.writeText(portal.target);
                        }
                        showToast(`EMAIL SIGNAL COPIED: ${portal.target}`);
                        window.location.href = `mailto:${portal.target}`;
                      } else {
                        warpToNode(portal.target);
                      }
                    }}
                    className="px-2 py-1.5 rounded border border-white/10 bg-white/[0.03] hover:border-white/30 hover:bg-white/[0.08] text-left"
                  >
                    <div className="text-[10px] font-mono font-semibold text-white">{portal.label}</div>
                    <div className="text-[9px] font-mono text-slate-400 truncate">{portal.sublabel}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
