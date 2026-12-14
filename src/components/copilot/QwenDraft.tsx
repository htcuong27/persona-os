import { useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { Persona } from '../../types/models';
import { copilotErrorMessage } from '../../utils/copilot/errorMessage';
import { isLocalWorkspace } from '../../utils/copilot/localDraft';
import { Button, Modal } from '../ui';

interface Draft {
  text: string;
  apply: () => void | Promise<void>;
}

interface Props {
  label: string;
  disabled?: boolean;
  generate: (persona: Persona) => Promise<Draft>;
}

export function QwenDraft(props: Props) {
  const persona = usePersonaStore(selectActivePersona);
  const userId = usePersonaStore(s => s.authUser?.id);
  if (!persona || !isLocalWorkspace()) return null;
  return <DraftButton key={userId + '/' + persona.id} {...props} persona={persona} />;
}

function DraftButton({ label, generate, disabled, persona }: Props & { persona: Persona }) {
  const { t } = useTranslation();
  const labels = t.v3.copilot;
  const [draft, setDraft] = useState<Draft>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'generate' | 'apply'>();
  const [open, setOpen] = useState(false);
  const request = useRef(0);
  const close = () => {
    if (busy === 'apply') return;
    request.current++;
    setOpen(false);
    setDraft(undefined);
    setBusy(undefined);
  };
  const run = async (action: 'generate' | 'apply') => {
    const id = ++request.current;
    setOpen(true);
    setError('');
    setBusy(action);
    try {
      if (action === 'generate') {
        const next = await generate(persona);
        if (id === request.current) setDraft(next);
      } else if (draft) {
        await draft.apply();
        setOpen(false);
        setDraft(undefined);
      }
    } catch (err) {
      if (id === request.current) setError(err instanceof Error ? copilotErrorMessage(err.message, labels) : labels.failed);
    } finally {
      if (id === request.current) setBusy(undefined);
    }
  };
  return <>
    <Button type="button" size="sm" variant="accent-subtle" disabled={disabled || !!busy}
      leftIcon={<Sparkles className="h-3.5 w-3.5" />} onClick={() => void run('generate')}>
      {label}
    </Button>
    <Modal open={open} onClose={close} title={label} subtitle={labels.draftHint} size="md"
      footer={<div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="secondary" disabled={busy === 'apply'} onClick={close}>{t.common.cancel}</Button>
        {!busy && <Button type="button" variant="outline" onClick={() => void run('generate')}>{labels.again}</Button>}
        {draft && <Button type="button" variant="primary" disabled={!!busy || disabled} onClick={() => void run('apply')}>
          {labels.useDraft}
        </Button>}
      </div>}>
      {busy === 'generate' && <p role="status" className="text-sm text-cyan-300">{labels.testing}</p>}
      {error && <p role="alert" className="break-words text-sm text-rose-300">{error}</p>}
      {draft && <p className="whitespace-pre-wrap break-words text-sm leading-6 text-zinc-200">{draft.text}</p>}
    </Modal>
  </>;
}
