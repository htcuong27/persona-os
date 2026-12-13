import { useSyncExternalStore } from 'react';
import { useAutopilotSchedule, subscribe } from '../../hooks/useAutopilotSchedule';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { intervals, nextCycle } from '../../utils/automation/schedule';
import { Input, SegmentedControl, Select } from '../ui';

export function AutopilotSchedule({ enabled }: { enabled: boolean }) {
  const { t, language } = useTranslation();
  const c = t.automation.control;
  const { schedule, last, change } = useAutopilotSchedule();
  const summary = usePersonaStore((s) => s.lastAutopilotSummary);
  const lastAt = summary?.personaId === usePersonaStore((s) => s.activePersonaId)
    ? summary?.ranAt : Number(last);
  const queued = usePersonaStore((s) => s.automationJobs.filter((job) => job.status === 'queued').length);
  const running = usePersonaStore((s) => s.isAutomationRunning);
  const next = useSyncExternalStore(subscribe, () => nextCycle(schedule, Date.now()));
  const mode = !next ? 'off' : schedule.includes(':') ? 'daily' : 'interval';
  const time = new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-GB', {
    dateStyle: 'short', timeStyle: 'medium', hour12: false,
  });
  return (
    <section className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-200">{c.statusHeading}</h2>
      <dl className="grid gap-3 text-xs text-zinc-400 sm:grid-cols-3">
        <div>
          <dt>{c.lastCycle}</dt>
          <dd className="mt-1 font-medium tabular-nums text-zinc-100">{lastAt && Number.isFinite(new Date(lastAt).getTime()) ? time.format(lastAt) : c.never}</dd>
        </div>
        <div>
          <dt>{c.nextCycle}</dt>
          <dd className="mt-1 font-medium tabular-nums text-cyan-300">
            {!enabled ? t.automation.pausedBadge : next ? time.format(next) : c.off}
          </dd>
        </div>
        <div>
          <dt>{c.queued}</dt>
          <dd className="mt-1 font-medium text-zinc-100">{queued} {running && t.automation.runningCycle}</dd>
        </div>
      </dl>
      <div className="space-y-3 border-t border-zinc-800 pt-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-200">{c.scheduleHeading}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            className="flex-wrap"
            ariaLabel={c.scheduleHeading}
            value={mode}
            onChange={(value) => {
              if (value !== mode) change(value === 'daily' ? '08:00' : value === 'interval' ? '60' : '');
            }}
            options={[
              { value: 'off', label: c.off },
              { value: 'daily', label: c.daily },
              { value: 'interval', label: c.interval },
            ]}
          />
          {mode === 'daily' && (
            <Input type="time" size="sm" className="max-w-36" aria-label={c.daily}
              value={schedule} onChange={(e) => { if (e.target.value) change(e.target.value); }} />
          )}
          {mode === 'interval' && (
            <div className="w-40">
              <Select size="sm" aria-label={c.interval} value={schedule} onChange={change}
                options={intervals.map((value) => ({ value, label: value + ' ' + c.minutes }))} />
            </div>
          )}
        </div>
        <p className="text-xs leading-relaxed text-zinc-400">{c.scheduleHint}</p>
      </div>
    </section>
  );
}
