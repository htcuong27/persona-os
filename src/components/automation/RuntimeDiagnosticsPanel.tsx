import { ArrowRight } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { PersonaAutomationConfig } from '../../types/models';
import { Button } from '../ui';

interface RuntimeDiagnosticsPanelProps {
  config: PersonaAutomationConfig;
}

export function RuntimeDiagnosticsPanel({ config }: RuntimeDiagnosticsPanelProps) {
  const lastAutopilotSummary = usePersonaStore((s) =>
    s.lastAutopilotSummary?.personaId === config.personaId ? s.lastAutopilotSummary : null,
  );
  const setAutomationSubTab = usePersonaStore((s) => s.setAutomationSubTab);
  const setActiveTab = usePersonaStore((s) => s.setActiveTab);
  const { t } = useTranslation();
  const d = t.automation.diagnostics;
  const a = t.automation.actions;
  if (!lastAutopilotSummary) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-xs font-semibold text-zinc-300">{d.lastRunHeading}</h2>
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
    </section>
  );
}
