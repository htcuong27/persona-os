import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity as ActivityIcon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { PersonaAutomationConfig } from '../../types/models';
import {
  computePipelineBlockers,
  evaluateRuntimeChecks,
  parseRuntimeHealthPayload,
  type DiagnosticActionTarget,
  type DiagnosticCheckStatus,
  type RuntimeCheckResult,
  type RuntimeHealthSnapshot,
} from '../../utils/automation/runtimeDiagnostics';
import { Badge, Button } from '../ui';

interface RuntimeDiagnosticsPanelProps {
  config: PersonaAutomationConfig;
}

export function RuntimeDiagnosticsPanel({ config }: RuntimeDiagnosticsPanelProps) {
  const copilotSettings = usePersonaStore((s) => s.copilotSettings);
  const automationSecrets = usePersonaStore((s) => s.automationSecrets);
  const webhookBridge = usePersonaStore((s) => s.webhookBridge);
  const activities = usePersonaStore((s) => s.activities);
  const approvalGates = usePersonaStore((s) => s.approvalGates);
  const automationJobs = usePersonaStore((s) => s.automationJobs);
  const lastAutopilotSummary = usePersonaStore((s) =>
    s.lastAutopilotSummary?.personaId === config.personaId ? s.lastAutopilotSummary : null,
  );
  const openSettingsModal = usePersonaStore((s) => s.openSettingsModal);
  const setAutomationSubTab = usePersonaStore((s) => s.setAutomationSubTab);
  const setActiveTab = usePersonaStore((s) => s.setActiveTab);
  const openActivityOutput = usePersonaStore((s) => s.openActivityOutput);
  const { t } = useTranslation();

  const [health, setHealth] = useState<RuntimeHealthSnapshot | null>(null);
  const [checking, setChecking] = useState(false);

  const checkHealth = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const contentType = res.headers.get('Content-Type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) {
        setHealth(null);
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      setHealth(parseRuntimeHealthPayload(data));
    } catch {
      setHealth(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const checks = useMemo(
    () =>
      evaluateRuntimeChecks({
        health,
        config,
        copilotSettings,
        secrets: automationSecrets,
        webhookBridge,
      }),
    [health, config, copilotSettings, automationSecrets, webhookBridge],
  );

  const blockers = useMemo(
    () => computePipelineBlockers(activities, approvalGates, automationJobs),
    [activities, approvalGates, automationJobs],
  );

  const d = t.automation.diagnostics;
  const a = t.automation.actions;

  const triggerAction = useCallback(
    (target: DiagnosticActionTarget) => {
      if (target === 'ai-keys') openSettingsModal('ai-keys');
      else if (target === 'webhooks') openSettingsModal('webhooks');
      else if (target === 'approvals') setAutomationSubTab('approvals');
      else if (target === 'queue') setAutomationSubTab('queue');
    },
    [openSettingsModal, setAutomationSubTab],
  );

  const formatRow = (check: RuntimeCheckResult) => {
    const labelMap: Record<RuntimeCheckResult['id'], string> = {
      backend: d.backendLabel,
      copilot: d.copilotLabel,
      img: d.imageRenderLabel,
      vid: d.videoRenderLabel,
      publish: d.publishBridgeLabel,
    };
    const provider = check.provider ?? '';
    let detail = '';
    switch (check.detailKey) {
      case 'backendLocalDev':
        detail = d.backendLocalDev;
        break;
      case 'backendCloudflare':
        detail = d.backendCloudflare;
        break;
      case 'backendOffline':
        detail = d.backendOffline;
        break;
      case 'qwen4':
        detail = copilotSettings.provider === 'qwen35-local'
          ? t.v3.copilot.qwen35[health?.qwen35 ?? 'offline']
          : t.v3.copilot.qwen4[health?.qwen4 ?? 'offline'];
        break;
      case 'copilotHeuristic':
        detail = d.copilotHeuristicNote;
        break;
      case 'copilotMissingKey':
        detail = d.copilotMissingKey(provider);
        break;
      case 'copilotReady':
        detail = d.copilotReady(provider, check.source ?? 'API Key');
        break;
      case 'renderMock':
        detail = d.renderMockNote;
        break;
      case 'renderLocalWatch':
        detail = d.renderLocalWatchNote;
        break;
      case 'renderVideoUnsupported':
        detail = `${provider} supports image only — switch Video Provider to fal-ai, replicate, or custom-webhook`;
        break;
      case 'renderMissingWebhook':
        detail = d.renderMissingWebhook;
        break;
      case 'renderMissingKey':
        detail = d.renderMissingKey(provider);
        break;
      case 'renderReady':
        detail = check.host ? `${d.renderReady(provider)} (${check.host})` : d.renderReady(provider);
        break;
      case 'publishNotConfigured':
        detail = d.publishNotConfigured;
        break;
      case 'publishReady':
        detail = d.publishReady(check.host ?? '');
        break;
    }
    const actionLabel =
      check.actionTarget === 'ai-keys'
        ? a.openAiKeys
        : check.actionTarget === 'webhooks'
          ? a.openWebhooks
          : undefined;
    return { label: labelMap[check.id], detail, actionLabel };
  };

  const renderStatus = (status: DiagnosticCheckStatus) => {
    if (status === 'ready') {
      return {
        icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />,
        badgeVariant: 'emerald' as const,
        label: d.statusReady,
      };
    }
    if (status === 'simulated' || status === 'manual') {
      return {
        icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />,
        badgeVariant: 'amber' as const,
        label: status === 'manual' ? d.statusManual : d.statusSimulated,
      };
    }
    return {
      icon: <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />,
      badgeVariant: 'red' as const,
      label: d.statusBlocked,
    };
  };

  return (
    <section className="space-y-4 rounded-xl border border-cyan-500/30 bg-zinc-900/70 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-100 uppercase">
            <ActivityIcon className="h-4 w-4 text-cyan-400" />
            {d.heading}
          </h2>
          <p className="mt-0.5 text-[11px] text-zinc-400">{d.subtitle}</p>
        </div>

        <Button
          size="xs"
          variant="outline"
          loading={checking}
          onClick={() => void checkHealth()}
          leftIcon={<RefreshCw className="h-3 w-3" />}
        >
          {checking ? d.checking : d.recheckButton}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {checks.map((check) => {
          const meta = renderStatus(check.status);
          const info = formatRow(check);
          return (
            <div
              key={check.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950/75 px-3 py-2.5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {meta.icon}
                  <span className="text-xs font-medium text-zinc-200">{info.label}</span>
                  <Badge variant={meta.badgeVariant} size="sm" pill>
                    {meta.label}
                  </Badge>
                </div>
                <p className="text-[11px] leading-relaxed text-zinc-400">{info.detail}</p>
              </div>
              {info.actionLabel && check.actionTarget && (
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => triggerAction(check.actionTarget!)}
                  rightIcon={<ArrowRight className="h-3 w-3" />}
                  className="shrink-0 text-cyan-300 hover:bg-cyan-500/15"
                >
                  {info.actionLabel}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 border-t border-zinc-800/80 pt-3.5 md:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold tracking-wide text-zinc-300 uppercase">
            {d.blockersHeading}
          </p>
          {blockers.pendingGates === 0 &&
          blockers.missingOutputCount === 0 &&
          blockers.failedCount === 0 ? (
            <p className="text-[11px] text-emerald-400/90">{d.noBlockers}</p>
          ) : (
            <div className="space-y-1.5">
              {blockers.pendingGates > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                  <span>{d.blockerPendingGates(blockers.pendingGates)}</span>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => setAutomationSubTab('approvals')}
                    className="shrink-0 text-amber-300"
                  >
                    {a.openApprovals}
                  </Button>
                </div>
              )}
              {blockers.missingOutputCount > 0 && blockers.firstMissingOutputId && (
                <div className="flex items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                  <span>{d.blockerMissingOutputVideo(blockers.missingOutputCount)}</span>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      if (!blockers.firstMissingOutputId) return;
                      openActivityOutput(blockers.firstMissingOutputId);
                    }}
                    className="shrink-0 text-amber-300"
                  >
                    {a.openStudioBoard}
                  </Button>
                </div>
              )}
              {blockers.failedCount > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-md border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-200">
                  <span className="truncate">
                    {d.blockerFailedJobs(blockers.failedCount)}
                    {blockers.latestFailedMessage ? ` — ${blockers.latestFailedMessage}` : ''}
                  </span>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => setAutomationSubTab('queue')}
                    className="shrink-0 text-red-300"
                  >
                    {a.openQueue}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold tracking-wide text-zinc-300 uppercase">
            {d.lastRunHeading}
          </p>
          {!lastAutopilotSummary ? (
            <p className="text-[11px] text-zinc-500">{d.lastRunEmpty}</p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-800 bg-zinc-950/75 px-3 py-2 text-[11px] text-zinc-300">
              <div className="space-y-0.5">
                <p>
                  {d.lastRunStats(
                    lastAutopilotSummary.plannedEpisodes,
                    lastAutopilotSummary.jobsSucceeded,
                    lastAutopilotSummary.jobsFailed,
                    lastAutopilotSummary.pendingGatesTotal,
                  )}
                </p>
                {lastAutopilotSummary.lastError && (
                  <p className="text-red-300">{lastAutopilotSummary.lastError}</p>
                )}
              </div>
              {lastAutopilotSummary.destinationHint !== 'idle' && (
                <Button
                  size="xs"
                  variant="accent-subtle"
                  rightIcon={<ArrowRight className="h-3 w-3" />}
                  onClick={() => {
                    const dest = lastAutopilotSummary.destinationHint;
                    if (dest === 'approvals' || dest === 'queue') {
                      setAutomationSubTab(dest);
                    } else if (dest === 'planner' || dest === 'studio' || dest === 'publishing') {
                      void setActiveTab(dest);
                    }
                  }}
                >
                  {lastAutopilotSummary.destinationHint === 'approvals'
                    ? a.openApprovals
                    : lastAutopilotSummary.destinationHint === 'queue'
                      ? a.openQueue
                      : lastAutopilotSummary.destinationHint === 'planner'
                        ? a.openPlanner
                        : lastAutopilotSummary.destinationHint === 'publishing'
                          ? a.openPublishing
                          : a.openStudio}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
