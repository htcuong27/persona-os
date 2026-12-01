import { useMemo, useState } from 'react';
import { Loader2, PauseCircle, PlayCircle, Zap } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { ApprovalGateInbox } from './ApprovalGateInbox';
import { AutomationJobQueuePanel } from './AutomationJobQueuePanel';
import { AutopilotControlPanel } from './AutopilotControlPanel';
import { WebhookAndRulesPanel } from './WebhookAndRulesPanel';

type HubSubTab = 'control' | 'approvals' | 'queue' | 'webhooks';

export function AutomationHubView() {
  const automationConfig = usePersonaStore((s) => s.automationConfig);
  const automationJobs = usePersonaStore((s) => s.automationJobs);
  const approvalGates = usePersonaStore((s) => s.approvalGates);
  const isAutomationRunning = usePersonaStore((s) => s.isAutomationRunning);
  const updateAutomationConfig = usePersonaStore((s) => s.updateAutomationConfig);
  const toggleAutonomyPause = usePersonaStore((s) => s.toggleAutonomyPause);
  const runAutopilotCycleNow = usePersonaStore((s) => s.runAutopilotCycleNow);
  const { t } = useTranslation();

  const [subTab, setSubTab] = useState<HubSubTab>('control');

  const pendingGateCount = useMemo(
    () => approvalGates.filter((g) => g.status === 'pending').length,
    [approvalGates],
  );
  const activeJobCount = useMemo(
    () => automationJobs.filter((j) => j.status === 'queued' || j.status === 'running').length,
    [automationJobs],
  );

  if (!automationConfig) return null;

  return (
    <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-zinc-950">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/50 px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-base font-semibold text-zinc-100">
            <Zap className="h-4 w-4 text-cyan-400" />
            {t.automation.heading}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">{t.automation.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleAutonomyPause()}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              automationConfig.enabled
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
            }`}
          >
            {automationConfig.enabled ? (
              <>
                <PauseCircle className="h-3.5 w-3.5" />
                {t.automation.pauseAutopilot}
              </>
            ) : (
              <>
                <PlayCircle className="h-3.5 w-3.5" />
                {t.automation.resumeAutopilot}
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isAutomationRunning || !automationConfig.enabled}
            onClick={() => void runAutopilotCycleNow()}
            className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAutomationRunning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )}
            {isAutomationRunning ? t.automation.runningCycle : t.automation.runCycleNow}
          </button>
        </div>
      </div>

      {/* Status Strip & Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/60 bg-zinc-900/25 px-6 py-2.5">
        <div className="inline-flex flex-wrap rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
          {(
            [
              { id: 'control', label: t.automation.tabs.control },
              { id: 'approvals', label: t.automation.tabs.approvals(pendingGateCount) },
              { id: 'queue', label: t.automation.tabs.queue(activeJobCount) },
              { id: 'webhooks', label: t.automation.tabs.webhooks },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                subTab === item.id
                  ? 'bg-cyan-500 font-semibold text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={`rounded-full px-2.5 py-0.5 font-medium ${
              automationConfig.enabled
                ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-zinc-800 text-zinc-400 ring-1 ring-zinc-700'
            }`}
          >
            {automationConfig.enabled ? t.automation.activeBadge : t.automation.pausedBadge}
          </span>
          <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono-code text-zinc-400 ring-1 ring-zinc-800">
            {t.automation.quotaLabel(
              automationConfig.generationsToday,
              automationConfig.maxDailyGenerations,
            )}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-6xl">
          {subTab === 'control' && (
            <AutopilotControlPanel
              config={automationConfig}
              onUpdate={(patch) => void updateAutomationConfig(patch)}
            />
          )}
          {subTab === 'approvals' && <ApprovalGateInbox gates={approvalGates} />}
          {subTab === 'queue' && <AutomationJobQueuePanel jobs={automationJobs} />}
          {subTab === 'webhooks' && <WebhookAndRulesPanel />}
        </div>
      </div>
    </main>
  );
}
