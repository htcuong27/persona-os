import { CheckCheck, CheckCircle2, Clapperboard, ShieldAlert, XCircle } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { ApprovalGateItem } from '../../types/models';

interface ApprovalGateInboxProps {
  gates: ApprovalGateItem[];
}

export function ApprovalGateInbox({ gates }: ApprovalGateInboxProps) {
  const approveGateItem = usePersonaStore((s) => s.approveGateItem);
  const rejectGateItem = usePersonaStore((s) => s.rejectGateItem);
  const approveAllPendingGates = usePersonaStore((s) => s.approveAllPendingGates);
  const openActivityInStudio = usePersonaStore((s) => s.openActivityInStudio);
  const { t } = useTranslation();

  const pending = gates.filter((g) => g.status === 'pending');

  if (pending.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-800 py-16 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500/70" />
        <p className="mt-3 text-sm font-medium text-zinc-200">{t.automation.approvals.emptyTitle}</p>
        <p className="mx-auto mt-1 max-w-md text-xs text-zinc-500">
          {t.automation.approvals.emptyDesc}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-amber-300">
          {t.automation.pendingGatesBadge(pending.length)}
        </span>
        <button
          type="button"
          onClick={() => void approveAllPendingGates()}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-500"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          {t.automation.approvals.approveAllButton}
        </button>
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
                <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  {t.automation.gates[gate.gateKind]}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-zinc-100">{gate.title}</h3>
              <p className="text-xs leading-relaxed text-zinc-400">{gate.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
              <button
                type="button"
                onClick={() => void approveGateItem(gate.id)}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.automation.approvals.approveButton}
              </button>

              <button
                type="button"
                onClick={() => openActivityInStudio(gate.activityId)}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                <Clapperboard className="h-3.5 w-3.5" />
                {t.automation.approvals.openStudioButton}
              </button>

              <button
                type="button"
                onClick={() => void rejectGateItem(gate.id)}
                className="ml-auto inline-flex items-center gap-1 rounded-md border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
              >
                <XCircle className="h-3.5 w-3.5" />
                {t.automation.approvals.rejectButton}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
