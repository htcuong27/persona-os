import { useMemo } from 'react';
import { PauseCircle, PlayCircle, Zap } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { Badge, Button, SegmentedControl } from '../ui';
import { ApprovalGateInbox } from './ApprovalGateInbox';
import { AutomationJobQueuePanel } from './AutomationJobQueuePanel';
import { AutopilotControlPanel } from './AutopilotControlPanel';

export function AutomationHubView() {
  const automationConfig = usePersonaStore((s) => s.automationConfig);
  const automationJobs = usePersonaStore((s) => s.automationJobs);
  const approvalGates = usePersonaStore((s) => s.approvalGates);
  const progress = usePersonaStore((s) => s.automationProgress);
  const isAutomationRunning = usePersonaStore((s) => s.isAutomationRunning);
  const updateAutomationConfig = usePersonaStore((s) => s.updateAutomationConfig);
  const toggleAutonomyPause = usePersonaStore((s) => s.toggleAutonomyPause);
  const runAutopilotCycleNow = usePersonaStore((s) => s.runAutopilotCycleNow);
  const subTab = usePersonaStore((s) => s.automationSubTab);
  const setSubTab = usePersonaStore((s) => s.setAutomationSubTab);
  const { t } = useTranslation();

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
    <main className="flex min-w-0 flex-1 flex-col overflow-y-auto md:overflow-hidden bg-zinc-950">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/50 px-3 py-3.5 md:px-6">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-zinc-100">
            <Zap className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            {t.automation.heading}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">{t.automation.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="accent-subtle"
            leftIcon={
              automationConfig.enabled ? (
                <PauseCircle className="h-3.5 w-3.5" />
              ) : (
                <PlayCircle className="h-3.5 w-3.5" />
              )
            }
            onClick={() => void toggleAutonomyPause()}
            className={
              automationConfig.enabled
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
            }
          >
            {automationConfig.enabled
              ? t.automation.pauseAutopilot
              : t.automation.resumeAutopilot}
          </Button>

          <Button
            size="sm"
            variant="primary"
            loading={isAutomationRunning}
            disabled={isAutomationRunning || !automationConfig.enabled}
            leftIcon={<Zap className="h-3.5 w-3.5" />}
            onClick={() => void runAutopilotCycleNow()}
          >
            {isAutomationRunning ? t.automation.runningCycle : t.automation.runCycleNow}
          </Button>
        </div>
      </div>

      {isAutomationRunning && progress && (
        <p role="status" className="px-4 py-2 text-xs text-cyan-300">{progress}</p>
      )}
      {/* Status Strip & Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/60 bg-zinc-900/25 px-3 py-2.5 md:px-6">
        <SegmentedControl
          className="flex-wrap"
          value={subTab}
          onChange={setSubTab}
          variant="subtle"
          size="sm"
          options={[
            { value: 'control', label: t.automation.tabs.control },
            { value: 'approvals', label: t.automation.tabs.approvals(pendingGateCount) },
            { value: 'queue', label: t.automation.tabs.queue(activeJobCount) },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <Badge
            variant={automationConfig.enabled ? 'emerald' : 'neutral'}
            pill
            size="sm"
          >
            {automationConfig.enabled ? t.automation.activeBadge : t.automation.pausedBadge}
          </Badge>
          <Badge variant="neutral" mono size="sm">
            {t.automation.quotaLabel(
              automationConfig.generationsToday,
              automationConfig.maxDailyGenerations,
            )}
          </Badge>
        </div>
      </div>

      {/* Body */}
      <div className="p-3 md:min-h-0 md:flex-1 md:overflow-y-auto md:p-6">
        <div className="mx-auto max-w-6xl">
          {subTab === 'control' && (
            <AutopilotControlPanel
              config={automationConfig}
              onUpdate={(patch) => void updateAutomationConfig(patch)}
            />
          )}
          {subTab === 'approvals' && <ApprovalGateInbox gates={approvalGates} />}
          {subTab === 'queue' && <AutomationJobQueuePanel jobs={automationJobs} />}
        </div>
      </div>
    </main>
  );
}
