import { useEffect, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Sparkles, UserPlus } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { MediaImage } from '../common/MediaImage';
import { NewPersonaModal } from './NewPersonaModal';

export function PersonaSwitcher() {
  const personas = usePersonaStore((s) => s.personas);
  const activePersona = usePersonaStore(selectActivePersona);
  const setActivePersona = usePersonaStore((s) => s.setActivePersona);
  const loadSamplePersona = usePersonaStore((s) => s.loadSamplePersona);
  const isLoading = usePersonaStore((s) => s.isLoading);
  const { t } = useTranslation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  if (!activePersona) return null;

  return (
    <div ref={containerRef} className="relative mb-3 border-b border-zinc-800/80 pb-3">
      <div className="mb-1 flex items-center justify-between px-1">
        <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
          {t.multiPersona.switcherLabel}
        </span>
        <span className="font-mono-code text-[10px] text-zinc-500">{personas.length}</span>
      </div>

      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        className="flex w-full items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/90 px-2.5 py-2 text-left transition-colors hover:border-zinc-700"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-zinc-900 text-[11px] font-bold text-indigo-300">
          {activePersona.avatarMediaId ? (
            <MediaImage
              mediaId={activePersona.avatarMediaId}
              alt={activePersona.name}
              className="h-full w-full object-cover"
            />
          ) : (
            activePersona.name.slice(0, 1).toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-zinc-100">{activePersona.name}</p>
          <p className="truncate text-[10px] text-zinc-500">
            {activePersona.niche || t.multiPersona.noNiche}
          </p>
        </div>

        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
      </button>

      {menuOpen && (
        <div className="absolute right-0 left-0 z-40 mt-1.5 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl">
          <div className="max-h-56 overflow-y-auto p-1">
            {personas.map((persona) => {
              const isCurrent = persona.id === activePersona.id;
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void setActivePersona(persona.id);
                  }}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
                    isCurrent
                      ? 'bg-indigo-500/15 text-zinc-100'
                      : 'text-zinc-300 hover:bg-zinc-800/80'
                  }`}
                >
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-zinc-950 text-[10px] font-semibold text-indigo-300">
                    {persona.avatarMediaId ? (
                      <MediaImage
                        mediaId={persona.avatarMediaId}
                        alt={persona.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      persona.name.slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium">{persona.name}</p>
                    {persona.niche && (
                      <p className="truncate text-[9px] text-zinc-500">{persona.niche}</p>
                    )}
                  </div>
                  {isCurrent && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-400" />}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-zinc-800 p-1.5">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setNewModalOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-indigo-300 transition-colors hover:bg-indigo-500/15"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {t.multiPersona.newPersonaButton}
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setMenuOpen(false);
                void loadSamplePersona();
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              {t.multiPersona.addSampleButton}
            </button>
          </div>
        </div>
      )}

      <NewPersonaModal open={newModalOpen} onClose={() => setNewModalOpen(false)} />
    </div>
  );
}
