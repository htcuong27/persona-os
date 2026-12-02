import { useState } from 'react';
import { Copy, Download, ExternalLink, RefreshCw, Send } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { downloadN8nWorkflowBlueprint } from '../../utils/automation/webhookBridgeService';
import { Button, FormField, IconButton, Input } from '../ui';

const SECTION_CLASS = 'space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4';
const HELP_CLASS = 'text-xs leading-relaxed text-zinc-400';

export function SettingsWebhooksSection() {
  const persona = usePersonaStore(selectActivePersona);
  const automationSecrets = usePersonaStore((s) => s.automationSecrets);
  const updateAutomationSecrets = usePersonaStore((s) => s.updateAutomationSecrets);
  const webhookBridge = usePersonaStore((s) => s.webhookBridge);
  const updateWebhookBridge = usePersonaStore((s) => s.updateWebhookBridge);
  const testWebhookBridgeNow = usePersonaStore((s) => s.testWebhookBridgeNow);
  const syncInboundWebhookEventsNow = usePersonaStore((s) => s.syncInboundWebhookEventsNow);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();
  const guide = t.settings.webhookSetup;
  const labels = t.automation.webhooks;
  const [testing, setTesting] = useState(false);
  const [pingPassed, setPingPassed] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');

  const callbackUrl = `${window.location.origin}/api/webhooks/callback`;
  const publishUrl = webhookBridge?.outboundPublishUrl ?? '';

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      addToast(t.automation.toasts.copied(label), 'success');
    } catch {
      addToast(t.automation.toasts.clipboardDenied, 'error');
    }
  };

  const handleDownloadN8n = () => {
    if (!persona) return;
    const file = downloadN8nWorkflowBlueprint(persona, automationSecrets.inboundCallbackToken);
    addToast(t.automation.toasts.downloaded(file), 'success');
  };

  const handleTestPublish = async () => {
    setTesting(true);
    setPingPassed(null);
    try {
      setPingPassed(await testWebhookBridgeNow());
    } catch {
      setPingPassed(false);
    } finally {
      setTesting(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus('');
    try {
      setSyncStatus(guide.syncStatus(await syncInboundWebhookEventsNow()));
    } catch {
      setSyncStatus(guide.syncFailed);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      <p className={HELP_CLASS}>{guide.autoSave}</p>

      <details className={SECTION_CLASS}>
        <summary className="cursor-pointer text-sm font-semibold text-zinc-100">{guide.n8nTitle}</summary>
        <p className={HELP_CLASS}>{guide.n8nSteps}</p>
        <p className={HELP_CLASS}>{guide.n8nSample}</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="xs"
            disabled={!persona}
            onClick={handleDownloadN8n}
            leftIcon={<Download className="h-3 w-3" />}
          >
            {labels.exportN8nButton}
          </Button>
          <a
            href="https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:underline"
          >
            {guide.n8nDocs}
            <ExternalLink aria-hidden="true" className="h-3 w-3" />
          </a>
        </div>
      </details>

      <section className={SECTION_CLASS}>
        <h3 className="text-sm font-semibold text-zinc-100">{guide.sendTitle}</h3>
        <p id="webhook-send-help" className={HELP_CLASS}>{guide.sendHint}</p>

        <FormField label={guide.publishLabel} htmlFor="publish-webhook-url" compact>
          <Input
            id="publish-webhook-url"
            aria-describedby="webhook-send-help"
            type="url"
            size="md"
            value={publishUrl}
            disabled={!persona || testing}
            onChange={(e) => {
              setPingPassed(null);
              void updateWebhookBridge({ outboundPublishUrl: e.target.value });
            }}
            placeholder="https://n8n.example.com/webhook/persona-os-publish"
            className="bg-zinc-900"
          />
        </FormField>
        <Button
          variant="outline"
          size="xs"
          loading={testing}
          disabled={!persona || !publishUrl.trim() || testing}
          onClick={() => void handleTestPublish()}
          leftIcon={<Send className="h-3 w-3 text-cyan-400" />}
        >
          {guide.testPublish}
        </Button>
        <div aria-live="polite">
          {pingPassed !== null && (
            <p className={`text-xs leading-relaxed ${pingPassed ? 'text-emerald-300' : 'text-amber-300'}`}>
              {pingPassed ? guide.pingPassed : guide.pingFailed}
            </p>
          )}
        </div>

        <div className="space-y-3 border-t border-zinc-800 pt-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              { field: 'outboundRenderUrl', label: guide.imageLabel, example: 'render-image' },
              { field: 'outboundVideoRenderUrl', label: guide.videoLabel, example: 'render-video' },
            ] as const).map(({ field, label, example }) => (
              <FormField key={field} label={label} htmlFor={field} compact>
                <Input
                  id={field}
                  aria-describedby="webhook-render-help"
                  type="url"
                  size="md"
                  value={webhookBridge?.[field] ?? ''}
                  disabled={!persona}
                  onChange={(e) => void updateWebhookBridge({ [field]: e.target.value })}
                  placeholder={`https://example.com/webhook/${example}`}
                  className="bg-zinc-900"
                />
              </FormField>
            ))}
          </div>
          <p id="webhook-render-help" className={HELP_CLASS}>{guide.renderHint}</p>
        </div>
      </section>

      <section className={SECTION_CLASS}>
        <h3 className="text-sm font-semibold text-zinc-100">{guide.receiveTitle}</h3>
        <p id="callback-url-help" className={HELP_CLASS}>{guide.receiveHint}</p>
        <FormField label={guide.callbackLabel} htmlFor="webhook-callback-url" compact>
          <div className="flex items-center gap-2">
            <Input
              id="webhook-callback-url"
              aria-describedby="callback-url-help"
              type="text"
              size="md"
              mono
              readOnly
              value={callbackUrl}
              className="min-w-0 bg-zinc-900 text-zinc-300"
            />
            <IconButton
              aria-label={`${t.common.copy} ${guide.callbackLabel}`}
              title={t.common.copy}
              variant="outline"
              size="md"
              onClick={() => void handleCopy(callbackUrl, guide.callbackLabel)}
              icon={<Copy className="h-3.5 w-3.5" />}
            />
          </div>
        </FormField>
        <Button
          variant="outline"
          size="xs"
          loading={syncing}
          disabled={!persona || syncing}
          onClick={() => void handleSync()}
          leftIcon={<RefreshCw className="h-3 w-3" />}
        >
          {guide.sync}
        </Button>
        <div aria-live="polite">{syncStatus && <p className={HELP_CLASS}>{syncStatus}</p>}</div>

        <details className="border-t border-zinc-800 pt-3">
          <summary className="cursor-pointer text-xs font-medium text-zinc-200">{guide.authTitle}</summary>
          <div className="mt-3 space-y-3">
            <FormField label={labels.inboundTokenLabel} htmlFor="webhook-callback-token" compact>
              <div className="flex items-center gap-2">
                <Input
                  id="webhook-callback-token"
                  aria-describedby="webhook-token-help"
                  type="password"
                  autoComplete="off"
                  size="md"
                  mono
                  value={automationSecrets.inboundCallbackToken}
                  onChange={(e) => void updateAutomationSecrets({ inboundCallbackToken: e.target.value })}
                  className="min-w-0 bg-zinc-900"
                />
                <IconButton
                  aria-label={`${t.common.copy} ${labels.inboundTokenLabel}`}
                  title={t.common.copy}
                  variant="outline"
                  size="md"
                  disabled={!automationSecrets.inboundCallbackToken.trim()}
                  onClick={() => void handleCopy(automationSecrets.inboundCallbackToken, labels.inboundTokenLabel)}
                  icon={<Copy className="h-3.5 w-3.5" />}
                />
              </div>
              <p id="webhook-token-help" className={`mt-1 ${HELP_CLASS}`}>{guide.tokenHint}</p>
            </FormField>
            <FormField label={labels.signingSecretLabel} htmlFor="webhook-signing-secret" compact>
              <Input
                id="webhook-signing-secret"
                aria-describedby="webhook-signing-help"
                type="password"
                autoComplete="off"
                size="md"
                mono
                value={automationSecrets.webhookSigningSecret}
                disabled={testing}
                onChange={(e) => {
                  setPingPassed(null);
                  void updateAutomationSecrets({ webhookSigningSecret: e.target.value });
                }}
                className="bg-zinc-900"
              />
              <p id="webhook-signing-help" className={`mt-1 ${HELP_CLASS}`}>{guide.signingHint}</p>
            </FormField>
          </div>
        </details>
      </section>
    </>
  );
}
