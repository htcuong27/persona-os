import { buildPath, navigateTo } from '../../router';
import { CheckCheck, CheckCircle2, Clapperboard, ShieldAlert, XCircle } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { ApprovalGateItem } from '../../types/models';
import { Badge, Button, EmptyState } from '../ui';

interface ApprovalGateInboxProps {
  gates: ApprovalGateItem[];
}

export function ApprovalGateInbox({ gates }: ApprovalGateInboxProps) {
  const approveGateItem = usePersonaStore((s) => s.approveGateItem);
  const rejectGateItem = usePersonaStore((s) => s.rejectGateItem);
  const approveAllPendingGates = usePersonaStore((s) => s.approveAllPendingGates);

  const { t } = useTranslation();

  const pending = gates.filter((g) => g.status === 'pending');

  if (pending.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-8 w-8 text-emerald-500/70" />}
        title={t.automation.approvals.emptyTitle}
        description={t.automation.approvals.emptyDesc}
        className="rounded-xl py-16"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-amber-300">
          {t.automation.pendingGatesBadge(pending.length)}
        </span>
        <Button
          size="sm"
          variant="primary"
          leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
          onClick={() => void approveAllPendingGates()}
          className="bg-emerald-600 text-white hover:bg-emerald-500"
        >
          {t.automation.approvals.approveAllButton}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {pending.map((gate) => (
          <article
            key={gate.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-amber-500/30 bg-zinc-900/70 p-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                <Badge variant="amber" size="xs" className="font-semibold">
                  {t.automation.gates[gate.gateKind]}
                </Badge>
              </div>
              <h3 className="text-sm font-semibold text-zinc-100">{gate.title}</h3>
              <p className="text-xs leading-relaxed text-zinc-400">{gate.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
              <Button
                size="sm"
                variant="primary"
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                onClick={() => void approveGateItem(gate.id)}
              >
                {t.automation.approvals.approveButton}
              </Button>

              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Clapperboard className="h-3.5 w-3.5" />}
                onClick={() => navigateTo(buildPath({ kind: 'studio', activityId: gate.activityId, shotId: gate.shotId, surface: 'storyboard' }))}
                className="bg-zinc-950 text-zinc-300"
              >
                {t.automation.approvals.openStudioButton}
              </Button>

              <Button
                size="sm"
                variant="danger-outline"
                leftIcon={<XCircle className="h-3.5 w-3.5" />}
                onClick={() => void rejectGateItem(gate.id)}
                className="ml-auto border-zinc-800 bg-transparent text-zinc-400 hover:border-rose-500/40 hover:bg-transparent hover:text-rose-300"
              >
                {t.automation.approvals.rejectButton}
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
