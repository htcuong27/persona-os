import { useEffect, useRef } from 'react';
import { SOCIAL_PLATFORMS } from '../constants/persona';
import { buildPath } from '../router/routes';
import { navigateTo } from '../router/history';
import { usePersonaStore } from '../store/usePersonaStore';
import { isReminderDue } from '../utils/publishing';
import { useTranslation } from './useTranslation';

export function usePublishReminders() {
  const { t } = useTranslation();
  const activities = usePersonaStore((s) => s.activities);
  const personaId = usePersonaStore((s) => s.activePersonaId);
  const shown = useRef(new Set<string>());
  useEffect(() => {
    if (!personaId) return;
    const check = () => {
      if (document.hidden) return;
      const state = usePersonaStore.getState();
      if (!state.authUser || state.activePersonaId !== personaId) return;
      const due = new Set<string>();
      for (const activity of activities) {
        if (activity.personaId !== personaId || !activity.outputVideo) continue;
        for (const platform of SOCIAL_PLATFORMS) {
          const entry = activity.publishing[platform];
          if (!isReminderDue(entry, Date.now())) continue;
          const key = JSON.stringify([personaId, activity.id, platform, entry.scheduledAt]);
          due.add(key);
          if (shown.current.has(key)) continue;
          state.addToast([t.publishing.due, t.publishing.platforms[platform], activity.title].join(' · '), 'info', {
            label: t.publishing.heading,
            onClick: () => navigateTo(buildPath({ kind: 'publishing', activityId: activity.id })),
          });
        }
      }
      shown.current = due;
    };
    check();
    const timer = window.setInterval(check, 15000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [activities, personaId, t]);
}
