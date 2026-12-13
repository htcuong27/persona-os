import { useEffect, useSyncExternalStore } from 'react';
import { usePersonaStore } from '../store/usePersonaStore';
import { nextCycle, scheduleKey } from '../utils/automation/schedule';
import { getTranslations } from '../i18n/translations';

export function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh);
  window.addEventListener('autopilot-change', refresh);
  return () => {
    window.removeEventListener('storage', refresh);
    window.removeEventListener('autopilot-change', refresh);
  };
}

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function reportError() {
  const state = usePersonaStore.getState();
  state.addToast(getTranslations(state.language).automation.control.scheduleError, 'error');
}

export function useAutopilotSchedule() {
  const user = usePersonaStore((s) => s.authUser?.id);
  const persona = usePersonaStore((s) => s.activePersonaId);
  const key = user && persona ? scheduleKey(user, persona) : '';
  const schedule = useSyncExternalStore(subscribe, () => read(key));
  const last = useSyncExternalStore(subscribe, () => read(key + ':last'));
  function change(value: string) {
    if (!key) return;
    try {
      localStorage.setItem(key, value);
      window.dispatchEvent(new Event('autopilot-change'));
    } catch {
      reportError();
    }
  }
  return { key, schedule, last, change };
}

export function useAutopilotTimer(enabled: boolean) {
  const { key, schedule } = useAutopilotSchedule();
  useEffect(() => {
    if (!enabled || !key) return;
    let cancelled = false;
    let timer: number;
    function arm() {
      const due = nextCycle(schedule, Date.now());
      if (!due || cancelled) return;
      timer = window.setTimeout(() => {
        const run = async () => {
          const state = usePersonaStore.getState();
          const config = state.automationConfig;
          if (cancelled || state.isLoading || !state.isHydrated || !config?.enabled || !state.authUser ||
              config.personaId !== state.activePersonaId ||
              scheduleKey(state.authUser.id, config.personaId) !== key ||
              read(key) !== schedule || Date.now() < due || Date.now() >= due + 60_000 ||
              Number(read(key + ':slot')) >= due) return;
          localStorage.setItem(key + ':slot', String(due));
          if (!state.isAutomationRunning) await state.runAutopilotCycleNow({ silent: true });
        };
        const task = navigator.locks
          ? navigator.locks.request(key, { ifAvailable: true }, (lock) => lock ? run() : undefined)
          : run();
        void task.catch(reportError).finally(arm);
        window.dispatchEvent(new Event('autopilot-change'));
      }, Math.max(0, due - Date.now()));
    }
    arm();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [enabled, key, schedule]);
}
