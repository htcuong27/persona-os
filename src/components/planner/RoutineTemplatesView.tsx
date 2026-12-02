import { useMemo, useState } from 'react';
import { CalendarPlus, Clock, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { STORY_ARC_COLOR_STYLES, WEEKDAYS_ORDERED } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { RoutineTemplate, StoryArc, VaultItem } from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Button, EmptyState, IconButton } from '../ui';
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
            <Repeat className="h-3.5 w-3.5 text-cyan-400" />
            {t.planner.routinesHeading}
          </h2>
          <p className="mt-0.5 text-[11px] text-zinc-400">{t.planner.routinesSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {routineTemplates.length > 0 && (
            <Button
              size="sm"
              variant="accent-subtle"
              leftIcon={<CalendarPlus className="h-3.5 w-3.5" />}
              onClick={() => void applyRoutineTemplatesToWeek(selectedDate)}
            >
              {t.planner.applyRoutinesWeek}
            </Button>
          )}

          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => {
              setEditingTemplate(null);
              setModalOpen(true);
            }}
          >
            {t.planner.addRoutineButton}
          </Button>
        </div>
      </div>

      {routineTemplates.length === 0 ? (
        <EmptyState
          compact
          icon={<Repeat className="h-6 w-6 text-zinc-600" />}
          title={t.planner.emptyRoutinesTitle}
          description={t.planner.emptyRoutinesDescription}
          className="py-14"
        />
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
                      <span className="inline-flex items-center gap-1 rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono-code text-[11px] font-semibold text-cyan-300">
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
                    <Button
                      size="xs"
                      variant={tpl.isActive ? 'accent-subtle' : 'secondary'}
                      onClick={() =>
                        void updateRoutineTemplate(tpl.id, { isActive: !tpl.isActive })
                      }
                      className={
                        tpl.isActive
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                      }
                    >
                      {tpl.isActive ? t.planner.routineActive : t.planner.routinePaused}
                    </Button>
                    <IconButton
                      aria-label={t.common.edit}
                      title={t.common.edit}
                      size="xs"
                      variant="ghost"
                      onClick={() => {
                        setEditingTemplate(tpl);
                        setModalOpen(true);
                      }}
                      icon={<Pencil className="h-3.5 w-3.5" />}
                    />
                    <IconButton
                      aria-label={t.common.delete}
                      title={t.common.delete}
                      size="xs"
                      variant="danger"
                      onClick={() => setPendingDelete(tpl)}
                      icon={<Trash2 className="h-3.5 w-3.5" />}
                    />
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
                            ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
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
                  <Button
                    size="xs"
                    variant="outline"
                    leftIcon={<CalendarPlus className="h-3 w-3 text-cyan-400" />}
                    onClick={() => void applyRoutineTemplateToDate(tpl.id, selectedDate)}
                    className="bg-zinc-950 hover:border-cyan-500/50 hover:text-cyan-200"
                  >
                    {t.planner.applyRoutineToSelectedDate(selectedDate)}
                  </Button>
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
