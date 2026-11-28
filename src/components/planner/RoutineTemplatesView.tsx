import { useMemo, useState } from 'react';
import { CalendarPlus, Clock, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { STORY_ARC_COLOR_STYLES, WEEKDAYS_ORDERED } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { RoutineTemplate, StoryArc, VaultItem } from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { RoutineTemplateModal } from './RoutineTemplateModal';

interface RoutineTemplatesViewProps {
  selectedDate: string;
  routineTemplates: RoutineTemplate[];
  storyArcs: StoryArc[];
  vaultItems: VaultItem[];
}

export function RoutineTemplatesView({
  selectedDate,
  routineTemplates,
  storyArcs,
  vaultItems,
}: RoutineTemplatesViewProps) {
  const updateRoutineTemplate = usePersonaStore((s) => s.updateRoutineTemplate);
  const deleteRoutineTemplate = usePersonaStore((s) => s.deleteRoutineTemplate);
  const applyRoutineTemplatesToWeek = usePersonaStore((s) => s.applyRoutineTemplatesToWeek);
  const applyRoutineTemplateToDate = usePersonaStore((s) => s.applyRoutineTemplateToDate);
  const { t } = useTranslation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<RoutineTemplate | null>(null);
  const [pendingDelete, setPendingDelete] = useState<RoutineTemplate | null>(null);

  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);
  const vaultMap = useMemo(() => new Map(vaultItems.map((v) => [v.id, v])), [vaultItems]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-4">
        <div>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
            <Repeat className="h-3.5 w-3.5 text-indigo-400" />
            {t.planner.routinesHeading}
          </h2>
          <p className="mt-0.5 text-[11px] text-zinc-400">{t.planner.routinesSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {routineTemplates.length > 0 && (
            <button
              type="button"
              onClick={() => void applyRoutineTemplatesToWeek(selectedDate)}
              className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              {t.planner.applyRoutinesWeek}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setEditingTemplate(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.planner.addRoutineButton}
          </button>
        </div>
      </div>

      {routineTemplates.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-900/30 py-14 text-center">
          <Repeat className="mb-2.5 h-6 w-6 text-zinc-600" />
          <p className="text-xs font-medium text-zinc-300">{t.planner.emptyRoutinesTitle}</p>
          <p className="mt-1 max-w-md text-[11px] text-zinc-500">
            {t.planner.emptyRoutinesDescription}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {routineTemplates.map((tpl) => {
            const arc = tpl.storyArcId ? arcMap.get(tpl.storyArcId) : undefined;
            const arcStyle = arc ? STORY_ARC_COLOR_STYLES[arc.color] : null;
            const attached = tpl.attachedVaultItemIds
              .map((id) => vaultMap.get(id))
              .filter((v): v is VaultItem => Boolean(v));

            return (
              <article
                key={tpl.id}
                className={`rounded-lg border p-4 transition-colors ${
                  tpl.isActive
                    ? 'border-zinc-800/90 bg-zinc-900/65'
                    : 'border-zinc-800/60 bg-zinc-950/60 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono-code text-[11px] font-semibold text-indigo-300">
                        <Clock className="h-3 w-3" />
                        {tpl.timeSlot}
                      </span>
                      <span className="font-mono-code text-[10px] text-zinc-500">
                        {tpl.aspectRatio}
                      </span>
                      {arc && arcStyle && (
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${arcStyle.badge}`}
                        >
                          {arc.title}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-zinc-100">{tpl.title}</h3>
                    {tpl.summary && <p className="mt-0.5 text-xs text-zinc-400">{tpl.summary}</p>}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        void updateRoutineTemplate(tpl.id, { isActive: !tpl.isActive })
                      }
                      className={`rounded-md border px-2 py-1 text-[10px] font-medium transition-colors ${
                        tpl.isActive
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      {tpl.isActive ? t.planner.routineActive : t.planner.routinePaused}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTemplate(tpl);
                        setModalOpen(true);
                      }}
                      title={t.common.edit}
                      className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(tpl)}
                      title={t.common.delete}
                      className="rounded p-1.5 text-zinc-400 hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {WEEKDAYS_ORDERED.map((day) => {
                    const active = tpl.weekdays.includes(day);
                    return (
                      <span
                        key={day}
                        className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                          active
                            ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                            : 'bg-zinc-950 text-zinc-600'
                        }`}
                      >
                        {t.planner.weekdaysShort[day]}
                      </span>
                    );
                  })}
                </div>

                {attached.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {attached.map((item) => (
                      <span
                        key={item.id}
                        className="rounded bg-zinc-950 px-2 py-0.5 text-[10px] text-zinc-400 ring-1 ring-zinc-800"
                      >
                        {item.name}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex justify-end border-t border-zinc-800/70 pt-2.5">
                  <button
                    type="button"
                    onClick={() => void applyRoutineTemplateToDate(tpl.id, selectedDate)}
                    className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-indigo-500/50 hover:text-indigo-200"
                  >
                    <CalendarPlus className="h-3 w-3 text-indigo-400" />
                    {t.planner.applyRoutineToSelectedDate(selectedDate)}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <RoutineTemplateModal
        open={modalOpen}
        editingTemplate={editingTemplate}
        storyArcs={storyArcs}
        vaultItems={vaultItems}
        onClose={() => setModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t.planner.deleteRoutineTitle}
        description={
          pendingDelete ? t.planner.deleteRoutineDescription(pendingDelete.title) : ''
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            void deleteRoutineTemplate(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
