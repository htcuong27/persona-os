import { useState, type FormEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { formatDuration } from '../../utils/format';

interface SceneHeaderProps {
  title: string;
  collapsed: boolean;
  shotCount: number;
  sceneDurationSec: number;
  onToggleCollapsed: () => void;
  onRename: (newTitle: string) => Promise<void>;
  onAddShot: () => void;
  onRequestDelete: () => void;
}

export function SceneHeader({
  title,
  collapsed,
  shotCount,
  sceneDurationSec,
  onToggleCollapsed,
  onRename,
  onAddShot,
  onRequestDelete,
}: SceneHeaderProps) {
  const { t } = useTranslation();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(title);

  const handleRenameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = titleInput.trim();
    if (trimmed) {
      await onRename(trimmed);
    }
    setIsEditingTitle(false);
  };

  return (
    <div className="flex items-center justify-between gap-2 border-b border-zinc-800/70 px-3.5 py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="rounded p-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
          aria-label={collapsed ? t.storyboard.expandScene : t.storyboard.collapseScene}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {isEditingTitle ? (
          <form onSubmit={(e) => void handleRenameSubmit(e)} className="flex flex-1 items-center gap-1">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              autoFocus
              className="min-w-0 flex-1 rounded border border-indigo-500 bg-zinc-950 px-2 py-1 text-xs font-medium text-zinc-100 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-indigo-600 p-1 text-white hover:bg-indigo-500"
              title={t.common.save}
            >
              <Check className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditingTitle(false);
                setTitleInput(title);
              }}
              className="rounded border border-zinc-700 p-1 text-zinc-400 hover:bg-zinc-800"
              title={t.common.cancel}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </form>
        ) : (
          <div className="flex min-w-0 items-center gap-2.5">
            <h3 className="truncate text-sm font-semibold text-zinc-100">{title}</h3>
            <span className="shrink-0 font-mono-code text-[11px] text-zinc-500">
              {t.storyboard.shotCount(shotCount)} · {formatDuration(sceneDurationSec)}
            </span>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onAddShot}
          className="inline-flex items-center gap-1 rounded-md border border-zinc-700/80 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-indigo-500/60 hover:bg-indigo-500/10 hover:text-indigo-200"
        >
          <Plus className="h-3 w-3" />
          {t.storyboard.addShot}
        </button>
        <button
          type="button"
          onClick={() => {
            setTitleInput(title);
            setIsEditingTitle(true);
          }}
          className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
          title={t.storyboard.renameScene}
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onRequestDelete}
          className="rounded p-1.5 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
          title={t.storyboard.deleteScene}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
