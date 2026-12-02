import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clapperboard,
  GitBranch,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  Workflow,
} from 'lucide-react';
import { STORY_ARC_COLOR_STYLES } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, ContinuityEntry, StoryArc } from '../../types/models';
import { ConfirmDialog } from '../common/ConfirmDialog';
import {
  Badge,
  Button,
  EmptyState,
  IconButton,
  Input,
  SegmentedControl,
  type SegmentedOption,
} from '../ui';
import { ContinuityEntryModal } from './ContinuityEntryModal';
import { StoryArcFlowBoard } from './StoryArcFlowBoard';
import { StoryArcModal } from './StoryArcModal';

interface TimelineItem {
  id: string;
  source: 'activity' | 'milestone';
  date: string;
  timeSlot?: string;
  storyArcId?: string;
  title: string;
  content: string;
  activity?: Activity;
  entry?: ContinuityEntry;
}

type MemoryViewMode = 'flow' | 'timeline';

export function MemoryAndArcsView() {
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const continuityEntries = usePersonaStore((s) => s.continuityEntries);
  const activities = usePersonaStore((s) => s.activities);
  const deleteStoryArc = usePersonaStore((s) => s.deleteStoryArc);
  const deleteContinuityEntry = usePersonaStore((s) => s.deleteContinuityEntry);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const { t } = useTranslation();

  const [selectedArcId, setSelectedArcId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<MemoryViewMode>('flow');
  const [searchQuery, setSearchQuery] = useState('');
  const [arcModalOpen, setArcModalOpen] = useState(false);
  const [editingArc, setEditingArc] = useState<StoryArc | null>(null);
  const [pendingDeleteArc, setPendingDeleteArc] = useState<StoryArc | null>(null);

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ContinuityEntry | null>(null);
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState<ContinuityEntry | null>(null);

  const arcMap = useMemo(() => new Map(storyArcs.map((a) => [a.id, a])), [storyArcs]);

  const arcStats = useMemo(() => {
    const map = new Map<string, { episodes: number; ready: number }>();
    for (const act of activities) {
      if (!act.storyArcId) continue;
      const cur = map.get(act.storyArcId) ?? { episodes: 0, ready: 0 };
      cur.episodes += 1;
      if (act.productionStatus === 'ready') cur.ready += 1;
      map.set(act.storyArcId, cur);
    }
    return map;
  }, [activities]);

  const timelineItems = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    for (const act of activities) {
      if (!act.continuityNote.trim()) continue;
      items.push({
        id: `act-${act.id}`,
        source: 'activity',
        date: act.date,
        timeSlot: act.timeSlot,
        storyArcId: act.storyArcId,
        title: act.title,
        content: act.continuityNote.trim(),
        activity: act,
      });
    }

    for (const entry of continuityEntries) {
      items.push({
        id: `mem-${entry.id}`,
        source: 'milestone',
        date: entry.date,
        storyArcId: entry.storyArcId,
        title: entry.title,
        content: entry.content,
        entry,
      });
    }

    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((item) => {
        if (selectedArcId !== 'all' && item.storyArcId !== selectedArcId) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.content.toLowerCase().includes(q) ||
          item.date.includes(q)
        );
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.timeSlot ?? '23:59').localeCompare(a.timeSlot ?? '23:59');
      });
  }, [activities, continuityEntries, selectedArcId, searchQuery]);

  const activeFlowArc = useMemo(() => {
    if (selectedArcId !== 'all') {
      return arcMap.get(selectedArcId) ?? storyArcs[0] ?? null;
    }
    return storyArcs[0] ?? null;
  }, [selectedArcId, arcMap, storyArcs]);

  const activeFlowArcActivities = useMemo(() => {
    if (!activeFlowArc) return [];
    return activities.filter((a) => a.storyArcId === activeFlowArc.id);
  }, [activities, activeFlowArc]);

  const selectedArcEpisodes = useMemo(() => {
    if (selectedArcId === 'all') return [];
    return activities.filter((a) => a.storyArcId === selectedArcId);
  }, [activities, selectedArcId]);

  const viewModeOptions = useMemo<SegmentedOption<MemoryViewMode>[]>(
    () => [
      {
        value: 'flow',
        label: t.memory.viewModeFlow,
        icon: <Workflow className="h-3.5 w-3.5" />,
      },
      {
        value: 'timeline',
        label: t.memory.viewModeTimeline,
        icon: <List className="h-3.5 w-3.5" />,
      },
    ],
    [t.memory.viewModeFlow, t.memory.viewModeTimeline],
  );

  return (
    <main className="flex-1 overflow-y-auto bg-zinc-950 p-5">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
              {t.memory.heading}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">{t.memory.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              size="xs"
              variant="subtle"
              value={viewMode}
              onChange={setViewMode}
              options={viewModeOptions}
              className="bg-zinc-900"
            />

            <Button
              variant="outline"
              size="sm"
              onClick={() => { setEditingArc(null); setArcModalOpen(true); }}
              leftIcon={<GitBranch className="h-3.5 w-3.5 text-cyan-400" />}
              className="border-zinc-700 bg-zinc-900 text-zinc-200"
            >
              {t.memory.addArcButton}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => { setEditingEntry(null); setEntryModalOpen(true); }}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              {t.memory.addLogButton}
            </Button>
          </div>
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
              {t.memory.arcsSectionTitle(storyArcs.length)}
            </h2>
            {selectedArcId !== 'all' && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setSelectedArcId('all')}
                className="text-cyan-400 hover:text-cyan-300"
              >
                {t.memory.showAllArcs}
              </Button>
            )}
          </div>

          {storyArcs.length === 0 ? (
            <EmptyState
              className="bg-zinc-900/30"
              icon={<GitBranch className="h-6 w-6 text-zinc-600" />}
              title={t.memory.emptyArcsTitle}
              description={<span className="inline-block max-w-md text-[11px]">{t.memory.emptyArcsDescription}</span>}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {storyArcs.map((arc) => {
                const stats = arcStats.get(arc.id) ?? { episodes: 0, ready: 0 };
                const style = STORY_ARC_COLOR_STYLES[arc.color];
                const isSelected =
                  viewMode === 'flow' ? activeFlowArc?.id === arc.id : selectedArcId === arc.id;

                return (
                  <article
                    key={arc.id}
                    onClick={() =>
                      setSelectedArcId(
                        viewMode === 'flow' ? arc.id : isSelected ? 'all' : arc.id,
                      )
                    }
                    className={`cursor-pointer rounded-lg border border-l-4 p-3.5 transition-colors ${style.border} ${
                      isSelected
                        ? 'border-cyan-500/70 bg-zinc-900 ring-1 ring-cyan-500/30'
                        : 'border-zinc-800/90 bg-zinc-900/55 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                          <h3 className="truncate text-xs font-semibold text-zinc-100">
                            {arc.title}
                          </h3>
                        </div>
                        <span
                          className={`mt-1.5 inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${style.badge}`}
                        >
                          {t.memory.arcStatuses[arc.status]}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <IconButton
                          aria-label={t.common.edit}
                          title={t.common.edit}
                          variant="ghost"
                          size="xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingArc(arc);
                            setArcModalOpen(true);
                          }}
                          icon={<Pencil className="h-3 w-3" />}
                        />
                        <IconButton
                          aria-label={t.common.delete}
                          title={t.common.delete}
                          variant="ghost"
                          size="xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteArc(arc);
                          }}
                          icon={<Trash2 className="h-3 w-3" />}
                          className="hover:bg-red-500/15 hover:text-red-400"
                        />
                      </div>
                    </div>

                    {arc.description && (
                      <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-zinc-400">
                        {arc.description}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between border-t border-zinc-800/70 pt-2 font-mono-code text-[10px] text-zinc-500">
                      <span>{t.memory.arcEpisodeCount(stats.episodes, stats.ready)}</span>
                      {arc.startDate && <span>{arc.startDate}</span>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {viewMode === 'flow' && activeFlowArc && (
            <StoryArcFlowBoard arc={activeFlowArc} arcActivities={activeFlowArcActivities} />
          )}

          {viewMode === 'timeline' && selectedArcId !== 'all' && selectedArcEpisodes.length > 0 && (
            <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/40 p-3.5">
              <p className="mb-2 text-[11px] font-semibold text-zinc-300">
                {t.memory.arcEpisodesHeading(selectedArcEpisodes.length)}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedArcEpisodes.map((ep) => (
                  <Button
                    key={ep.id}
                    variant="outline"
                    size="xs"
                    onClick={() => openActivityInStudio(ep.id)}
                    rightIcon={<ArrowRight className="h-3 w-3 text-cyan-400" />}
                    className="hover:border-cyan-500/50 hover:text-cyan-200"
                  >
                    <span className="font-mono-code text-[10px] text-zinc-500">{ep.date}</span>
                    <span>{ep.title}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              <BookOpen className="h-3.5 w-3.5 text-amber-400" />
              {t.memory.continuityLogHeading(timelineItems.length)}
            </h2>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <Input
                type="text"
                size="sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.memory.searchLogPlaceholder}
                className="bg-zinc-900 pl-8 placeholder-zinc-500"
              />
            </div>
          </div>

          {timelineItems.length === 0 ? (
            <EmptyState
              className="bg-zinc-900/30 py-12"
              icon={<BookOpen className="h-6 w-6 text-zinc-600" />}
              title={t.memory.emptyLogTitle}
              description={
                <span className="inline-block max-w-md text-[11px]">
                  {t.memory.emptyLogDescription}
                </span>
              }
            />
          ) : (
            <div className="relative space-y-3 border-l border-zinc-800 pl-5">
              {timelineItems.map((item) => {
                const arc = item.storyArcId ? arcMap.get(item.storyArcId) : undefined;
                const arcStyle = arc ? STORY_ARC_COLOR_STYLES[arc.color] : null;

                return (
                  <article
                    key={item.id}
                    className="relative rounded-lg border border-zinc-800/90 bg-zinc-900/60 p-3.5"
                  >
                    <span
                      className={`absolute top-4 -left-[25px] h-2.5 w-2.5 rounded-full ring-4 ring-zinc-950 ${
                        item.source === 'milestone' ? 'bg-cyan-400' : 'bg-amber-400'
                      }`}
                    />

                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code text-[11px] font-semibold text-zinc-300">
                          {item.date}
                          {item.timeSlot ? ` · ${item.timeSlot}` : ''}
                        </span>
                        <Badge variant={item.source === 'milestone' ? 'cyan' : 'amber'}>
                          {item.source === 'milestone'
                            ? t.memory.sourceMilestone
                            : t.memory.sourceActivity}
                        </Badge>
                        {arc && arcStyle && (
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${arcStyle.badge}`}
                          >
                            {arc.title}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {item.activity && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => openActivityInStudio(item.activity!.id)}
                            leftIcon={<Clapperboard className="h-3 w-3" />}
                            className="h-6 px-2 text-[10px] hover:border-cyan-500/50 hover:text-cyan-300"
                          >
                            {t.planner.openStudio}
                          </Button>
                        )}
                        {item.entry && (
                          <>
                            <IconButton
                              aria-label={t.common.edit}
                              title={t.common.edit}
                              variant="ghost"
                              size="xs"
                              onClick={() => { setEditingEntry(item.entry ?? null); setEntryModalOpen(true); }}
                              icon={<Pencil className="h-3 w-3" />}
                            />
                            <IconButton
                              aria-label={t.common.delete}
                              title={t.common.delete}
                              variant="ghost"
                              size="xs"
                              onClick={() => setPendingDeleteEntry(item.entry ?? null)}
                              icon={<Trash2 className="h-3 w-3" />}
                              className="hover:bg-red-500/15 hover:text-red-400"
                            />
                          </>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-1.5 text-xs font-semibold text-zinc-100">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">{item.content}</p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <StoryArcModal
        open={arcModalOpen}
        editingArc={editingArc}
        onClose={() => setArcModalOpen(false)}
      />

      <ContinuityEntryModal
        open={entryModalOpen}
        editingEntry={editingEntry}
        storyArcs={storyArcs}
        defaultArcId={selectedArcId !== 'all' ? selectedArcId : undefined}
        onClose={() => setEntryModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteArc)}
        title={t.memory.deleteArcTitle}
        description={pendingDeleteArc ? t.memory.deleteArcDescription(pendingDeleteArc.title) : ''}
        onCancel={() => setPendingDeleteArc(null)}
        onConfirm={() => {
          if (pendingDeleteArc) {
            void deleteStoryArc(pendingDeleteArc.id);
            if (selectedArcId === pendingDeleteArc.id) setSelectedArcId('all');
          }
          setPendingDeleteArc(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteEntry)}
        title={t.memory.deleteLogTitle}
        description={pendingDeleteEntry ? t.memory.deleteLogDescription(pendingDeleteEntry.title) : ''}
        onCancel={() => setPendingDeleteEntry(null)}
        onConfirm={() => {
          if (pendingDeleteEntry) void deleteContinuityEntry(pendingDeleteEntry.id);
          setPendingDeleteEntry(null);
        }}
      />
    </main>
  );
}
