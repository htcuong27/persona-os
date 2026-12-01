import { useState } from 'react';
import {
  Download,
  FolderSync,
  Loader2,
  RotateCcw,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { AutomationJob, AutomationJobStatus } from '../../types/models';
import { downloadRenderQueueManifest } from '../../utils/automation/folderWatcherService';
import { ConfirmDialog } from '../common/ConfirmDialog';

const STATUS_BADGE: Record<AutomationJobStatus, string> = {
  queued: 'border-zinc-700 bg-zinc-800 text-zinc-300',
  'awaiting-approval': 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  running: 'border-indigo-500/50 bg-indigo-500/15 text-indigo-300',
  succeeded: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  failed: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  cancelled: 'border-zinc-700 bg-zinc-900 text-zinc-500',
};

interface AutomationJobQueuePanelProps {
  jobs: AutomationJob[];
}

export function AutomationJobQueuePanel({ jobs }: AutomationJobQueuePanelProps) {
  const persona = usePersonaStore(selectActivePersona);
  const activities = usePersonaStore((s) => s.activities);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const retryAutomationJob = usePersonaStore((s) => s.retryAutomationJob);
  const cancelAutomationJob = usePersonaStore((s) => s.cancelAutomationJob);
  const clearCompletedAutomationJobs = usePersonaStore((s) => s.clearCompletedAutomationJobs);
  const pollLocalFolderWatcherNow = usePersonaStore((s) => s.pollLocalFolderWatcherNow);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const completedCount = jobs.filter(
    (j) => j.status === 'succeeded' || j.status === 'cancelled' || j.status === 'failed',
  ).length;

  const handleExportManifest = () => {
    if (!persona) return;
    const file = downloadRenderQueueManifest(persona, activities, vaultItems);
    addToast(t.automation.toasts.exported(file), 'success');
  };

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void pollLocalFolderWatcherNow({ interactive: true })}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <FolderSync className="h-3.5 w-3.5 text-sky-400" />
              {t.automation.queue.pollFolderNow}
            </button>

            <button
              type="button"
              onClick={handleExportManifest}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5 text-indigo-400" />
              {t.automation.queue.exportManifest}
            </button>
          </div>

          <button
            type="button"
            disabled={completedCount === 0}
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.automation.queue.clearCompleted}
          </button>
        </div>

        {jobs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 py-14 text-center">
            <Zap className="mx-auto h-7 w-7 text-zinc-700" />
            <p className="mt-3 text-sm font-medium text-zinc-300">{t.automation.queue.emptyTitle}</p>
            <p className="mt-1 text-xs text-zinc-500">{t.automation.queue.emptyDesc}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {jobs.slice(0, 60).map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800/90 bg-zinc-900/60 px-4 py-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[job.status]}`}
                    >
                      {job.status === 'running' && <Loader2 className="h-2.5 w-2.5 animate-spin" />}
                      {t.automation.jobStatuses[job.status]}
                    </span>
                    <span className="font-mono-code text-[10px] text-zinc-500">{job.kind}</span>
                    <span className="truncate text-xs font-medium text-zinc-100">{job.title}</span>
                  </div>
                  {job.resultSummary && (
                    <p className="text-[11px] text-emerald-400/90">{job.resultSummary}</p>
                  )}
                  {job.errorMessage && (
                    <p className="text-[11px] text-rose-400">{job.errorMessage}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {job.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => void retryAutomationJob(job.id)}
                      className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {t.automation.queue.retryButton}
                    </button>
                  )}
                  {(job.status === 'queued' || job.status === 'running') && (
                    <button
                      type="button"
                      onClick={() => void cancelAutomationJob(job.id)}
                      className="inline-flex items-center gap-1 rounded border border-zinc-800 px-2 py-1 text-[11px] text-zinc-400 hover:text-rose-300"
                    >
                      <X className="h-3 w-3" />
                      {t.automation.queue.cancelButton}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        title={t.automation.queue.confirmClearCompletedTitle}
        description={t.automation.queue.confirmClearCompletedDesc}
        confirmLabel={t.automation.queue.clearCompleted}
        onConfirm={() => {
          setConfirmClearOpen(false);
          void clearCompletedAutomationJobs();
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </>
  );
}
