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
import { Button, EmptyState } from '../ui';

const STATUS_BADGE: Record<AutomationJobStatus, string> = {
  queued: 'border-zinc-700 bg-zinc-800 text-zinc-300',
  'awaiting-approval': 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  running: 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300',
  'waiting-file': 'border-amber-500/40 text-amber-300',
  'waiting-callback': 'border-amber-500/40 text-amber-300',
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
  const { t, language } = useTranslation();
  const time = new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-GB', {
    dateStyle: 'short',
    timeStyle: 'medium',
    hour12: false,
  });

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
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<FolderSync className="h-3.5 w-3.5 text-sky-400" />}
              onClick={() => void pollLocalFolderWatcherNow({ interactive: true })}
            >
              {t.automation.queue.pollFolderNow}
            </Button>

            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Download className="h-3.5 w-3.5 text-cyan-400" />}
              onClick={handleExportManifest}
            >
              {t.automation.queue.exportManifest}
            </Button>
          </div>

          <Button
            size="sm"
            variant="outline"
            disabled={completedCount === 0}
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={() => setConfirmClearOpen(true)}
            className="border-zinc-800 bg-transparent text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
          >
            {t.automation.queue.clearCompleted}
          </Button>
        </div>

        {jobs.length === 0 ? (
          <EmptyState
            icon={<Zap className="h-7 w-7 text-zinc-700" />}
            title={t.automation.queue.emptyTitle}
            description={t.automation.queue.emptyDesc}
            className="rounded-xl py-14"
          />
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
                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] tabular-nums text-zinc-400">
                    <span>{t.automation.queue.createdAt} {time.format(job.createdAt)}</span>
                    {job.startedAt != null && job.status !== 'queued' && (
                      <span className="text-cyan-300">{t.automation.queue.startedAt} {time.format(job.startedAt)}</span>
                    )}
                    {job.completedAt != null && ['succeeded', 'failed', 'cancelled'].includes(job.status) && (
                      <span>{t.automation.queue.endedAt} {time.format(job.completedAt)}</span>
                    )}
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
                    <Button
                      size="xs"
                      variant="outline"
                      leftIcon={<RotateCcw className="h-3 w-3" />}
                      onClick={() => void retryAutomationJob(job.id)}
                      className="bg-zinc-950"
                    >
                      {t.automation.queue.retryButton}
                    </Button>
                  )}
                  {(job.status === 'queued' || job.status === 'running' || job.status.startsWith('waiting-')) && (
                    <Button
                      size="xs"
                      variant="danger-outline"
                      leftIcon={<X className="h-3 w-3" />}
                      onClick={() => void cancelAutomationJob(job.id)}
                      className="border-zinc-800 bg-transparent text-zinc-400 hover:bg-transparent hover:text-rose-300"
                    >
                      {t.automation.queue.cancelButton}
                    </Button>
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
