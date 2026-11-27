import { useState, type FormEvent } from 'react';
import { Check, Film, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useShotCraftStore } from '../../store/useShotCraftStore';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function ProjectSwitcher() {
  const projects = useShotCraftStore((s) => s.projects);
  const activeProjectId = useShotCraftStore((s) => s.activeProjectId);
  const setActiveProject = useShotCraftStore((s) => s.setActiveProject);
  const createProject = useShotCraftStore((s) => s.createProject);
  const renameProject = useShotCraftStore((s) => s.renameProject);
  const deleteProject = useShotCraftStore((s) => s.deleteProject);
  const { t } = useTranslation();

  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const pendingDeleteProject = projects.find((p) => p.id === pendingDeleteId);

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    await createProject(trimmed);
    setNewName('');
    setIsCreating(false);
  };

  const startRename = (id: string, currentName: string) => {
    setEditingId(id);
    setEditingName(currentName);
  };

  const handleRenameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    const trimmed = editingName.trim();
    if (trimmed) {
      await renameProject(editingId, trimmed);
    }
    setEditingId(null);
    setEditingName('');
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteId) return;
    await deleteProject(pendingDeleteId);
    setPendingDeleteId(null);
  };

  return (
    <section className="border-b border-zinc-800/80 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
          {t.projects.heading(projects.length)}
        </span>
        <button
          type="button"
          onClick={() => setIsCreating((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-indigo-400 transition-colors hover:bg-indigo-500/10 hover:text-indigo-300"
          title={t.projects.newProject}
        >
          <Plus className="h-3.5 w-3.5" />
          {t.common.new}
        </button>
      </div>

      {isCreating && (
        <form onSubmit={handleCreateSubmit} className="mb-2 flex items-center gap-1">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t.projects.projectNamePlaceholder}
            autoFocus
            className="min-w-0 flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-indigo-600 p-1 text-white transition-colors hover:bg-indigo-500"
            title={t.projects.create}
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setNewName('');
            }}
            className="rounded-md border border-zinc-700 p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
            title={t.common.cancel}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </form>
      )}

      <ul className="max-h-44 space-y-1 overflow-y-auto pr-0.5">
        {projects.map((project) => {
          const isActive = project.id === activeProjectId;
          const isEditing = project.id === editingId;

          if (isEditing) {
            return (
              <li key={project.id}>
                <form onSubmit={handleRenameSubmit} className="flex items-center gap-1">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    autoFocus
                    className="min-w-0 flex-1 rounded-md border border-indigo-500 bg-zinc-950 px-2 py-1 text-xs text-zinc-100 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded bg-indigo-600 p-1 text-white hover:bg-indigo-500"
                    title={t.projects.saveName}
                  >
                    <Check className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded border border-zinc-700 p-1 text-zinc-400 hover:bg-zinc-800"
                    title={t.common.cancel}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </form>
              </li>
            );
          }

          return (
            <li
              key={project.id}
              className={`group flex items-center justify-between gap-1 rounded-md px-2 py-1.5 text-xs transition-colors ${
                isActive
                  ? 'bg-indigo-500/15 text-indigo-200 ring-1 ring-indigo-500/30'
                  : 'text-zinc-300 hover:bg-zinc-800/70'
              }`}
            >
              <button
                type="button"
                onClick={() => void setActiveProject(project.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <Film
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isActive ? 'text-indigo-400' : 'text-zinc-500'
                  }`}
                />
                <span className="truncate font-medium">{project.name}</span>
              </button>

              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => startRename(project.id, project.name)}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100"
                  title={t.projects.renameProject}
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDeleteId(project.id)}
                  className="rounded p-1 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
                  title={t.projects.deleteProject}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={Boolean(pendingDeleteProject)}
        title={t.projects.deleteTitle}
        description={
          pendingDeleteProject
            ? t.projects.deleteDescription(pendingDeleteProject.name)
            : ''
        }
        confirmLabel={t.projects.deleteConfirm}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDeleteId(null)}
      />
    </section>
  );
}
