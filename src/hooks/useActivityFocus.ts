import { useEffect } from 'react';
import { usePersonaStore } from '../store/usePersonaStore';

export function useActivityFocus() {
  const id = usePersonaStore((s) => s.focusActivityId);
  useEffect(() => {
    if (!id) return;
    const row = document.getElementById('activity-' + id);
    if (!row) return;
    row.scrollIntoView({ block: 'center' });
    const flash = row.animate([{ outline: '2px solid #22d3ee' }, { outline: '2px solid transparent' }], 2200);
    return () => flash.cancel();
  }, [id]);
}
