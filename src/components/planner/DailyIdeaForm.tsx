import { useState } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { episodeContext, includesNames } from '../../utils/copilot/episodeContext';
import { draftFields } from '../../utils/copilot/localDraft';
import { QwenDraft } from '../copilot/QwenDraft';
import { Button, Input, Select, Textarea } from '../ui';

export function DailyIdeaForm({ date, timeSlot }: { date: string; timeSlot: string }) {
  const persona = usePersonaStore(selectActivePersona);
  const vault = usePersonaStore(s => s.vaultItems);
  const arcs = usePersonaStore(s => s.storyArcs);
  const addActivity = usePersonaStore(s => s.addActivity);
  const { t, language } = useTranslation();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [ids, setIds] = useState<string[]>([]);
  const [arc, setArc] = useState('');
  const [saving, setSaving] = useState(false);
  if (!persona) return null;
  const items = vault.filter(v => v.personaId === persona.id);
  const episode = {
    date, timeSlot, storyArcId: arc || undefined,
    attachedVaultItemIds: items.filter(v => ids.includes(v.id)).map(v => v.id),
  };
  const save = async () => {
    if (saving || !title.trim()) return;
    setSaving(true);
    try {
      const activity = await addActivity({ ...episode, title, summary });
      if (!activity) return;
      const state = usePersonaStore.getState();
      if (state.activeTab === 'planner' && state.selectedDate === date) state.openActivityInStudio(activity.id);
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={e => { e.preventDefault(); void save(); }}
      className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
      <label htmlFor="daily-idea" className="block font-semibold text-zinc-100">{t.planner.ideaLabel}</label>
      <Input id="daily-idea" value={title} onChange={e => setTitle(e.target.value)}
        placeholder={t.planner.quickAddPlaceholder} readOnly={saving} />
      <Textarea rows={2} value={summary} onChange={e => setSummary(e.target.value)}
        aria-label={t.planner.summaryLabel} placeholder={t.planner.summaryPlaceholder} readOnly={saving} />
      {arcs.length > 0 && <Select value={arc} onChange={setArc} aria-label={t.memory.linkedArcLabel}
        options={[{ value: '', label: t.memory.noArcOption }, ...arcs.map(a => ({ value: a.id, label: a.title }))]} />}
      {items.length > 0 && <fieldset>
        <legend className="mb-2 text-xs text-zinc-400">{t.planner.attachedVaultLabel} ({episode.attachedVaultItemIds.length})</legend>
        <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
          {items.map(v => <Button key={v.id} type="button" size="sm" disabled={saving}
            aria-pressed={ids.includes(v.id)} variant={ids.includes(v.id) ? 'accent-subtle' : 'outline'}
            className="max-w-full" onClick={() => setIds(prev => prev.includes(v.id) ? prev.filter(id => id !== v.id) : [...prev, v.id])}>
            <span className="truncate">{v.name}</span>
          </Button>)}
        </div>
      </fieldset>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <QwenDraft label={t.v3.copilot.idea} disabled={saving} generate={async () => {
          const state = usePersonaStore.getState();
          const context = episodeContext(persona, state, episode);
          const fields = await draftFields([
            'Write one short video idea in ' + language + '. Short title (max 70 characters) and separate one-sentence summary.',
            context.prompt, date, title, summary,
            'Put all selected reference names verbatim in summary. Avoid repeating these titles:',
            state.activities.filter(a => a.date === date).map(a => a.title).join(', '),
          ].join('\n'), ['title', 'summary'], d => d.title.length <= 70 && d.title !== d.summary && includesNames(d.summary, context.names));
          return {
            text: fields.title + '\n\n' + fields.summary,
            apply: () => { setTitle(fields.title); setSummary(fields.summary); },
          };
        }} />
        <Button type="submit" variant="primary" loading={saving} disabled={saving || !title.trim()}>{t.planner.saveOpen}</Button>
      </div>
    </form>
  );
}
