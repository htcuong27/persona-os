import { useEffect, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Sparkles, UserPlus } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { MediaImage } from '../common/MediaImage';
import { Button } from '../ui';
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
    <div ref={containerRef} className="relative min-w-0 sm:w-52"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          containerRef.current?.querySelector('button')?.focus();
        }
      }}
    >
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label={`${t.multiPersona.switcherLabel} · ${activePersona.name}`}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        className="flex w-full items-center gap-2 rounded-lg border border-transparent px-1.5 py-1 text-left transition-colors duration-150 hover:border-zinc-800 hover:bg-zinc-800/70"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-zinc-900 text-[11px] font-bold text-cyan-300">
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
          <p className="hidden truncate text-[11px] text-zinc-400 sm:block">
            {activePersona.niche || t.multiPersona.noNiche}
          </p>
        </div>

        <ChevronsUpDown className="size-4 shrink-0 text-zinc-400" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute left-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl"
        >
          <div className="max-h-56 overflow-y-auto p-1">
            {personas.map((persona) => {
              const isCurrent = persona.id === activePersona.id;
              return (
                <button
                  key={persona.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isCurrent}
                  onClick={() => {
                    setMenuOpen(false);
                    void setActivePersona(persona.id);
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors duration-150 ${
                    isCurrent
                      ? 'bg-cyan-500/15 text-zinc-100'
                      : 'text-zinc-300 hover:bg-zinc-800/80'
                  }`}
                >
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-zinc-950 text-[10px] font-semibold text-cyan-300">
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
                      <p className="truncate text-[11px] text-zinc-400">{persona.niche}</p>
                    )}
                  </div>
                  {isCurrent && <Check className="h-3.5 w-3.5 shrink-0 text-cyan-400" />}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-zinc-800 p-1.5">
            <Button
              variant="ghost"
              size="xs"
              fullWidth
              onClick={() => {
                setMenuOpen(false);
                setNewModalOpen(true);
              }}
              leftIcon={<UserPlus className="h-3.5 w-3.5" />}
              className="justify-start gap-2 text-cyan-300 hover:bg-cyan-400/15 hover:text-cyan-200"
            >
              {t.multiPersona.newPersonaButton}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              fullWidth
              disabled={isLoading}
              onClick={() => {
                setMenuOpen(false);
                void loadSamplePersona();
              }}
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-amber-400" />}
              className="justify-start gap-2"
            >
              {t.multiPersona.addSampleButton}
            </Button>
          </div>
        </div>
      )}

      <NewPersonaModal open={newModalOpen} onClose={() => setNewModalOpen(false)} />
    </div>
  );
}
