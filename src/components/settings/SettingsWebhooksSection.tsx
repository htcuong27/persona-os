import { Copy, Download, RefreshCw, Send, Webhook } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { downloadN8nWorkflowBlueprint } from '../../utils/automation/webhookBridgeService';
import { Button, FormField, IconButton, Input } from '../ui';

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

  const callbackUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/callback`
      : '/api/webhooks/callback';

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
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

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <Webhook className="h-4 w-4 text-cyan-400" />
          <span className="font-medium">{t.automation.webhooks.bridgeHeading}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="xs"
            onClick={() => void testWebhookBridgeNow()}
            leftIcon={<Send className="h-3 w-3 text-cyan-400" />}
            className="border-zinc-700 bg-zinc-900 text-zinc-200"
          >
            {t.automation.webhooks.testPingButton}
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() => void syncInboundWebhookEventsNow()}
            leftIcon={<RefreshCw className="h-3 w-3 text-emerald-400" />}
            className="border-zinc-700 bg-zinc-900 text-zinc-200"
          >
            {t.automation.webhooks.syncEventsButton}
          </Button>
          <Button
            variant="primary"
            size="xs"
            onClick={handleDownloadN8n}
            leftIcon={<Download className="h-3 w-3" />}
          >
            {t.automation.webhooks.exportN8nButton}
          </Button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-3.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 md:grid-cols-2">
        <FormField label={t.automation.webhooks.outboundRenderLabel} compact>
          <Input
            type="url"
            size="md"
            value={webhookBridge?.outboundRenderUrl ?? ''}
            onChange={(e) => void updateWebhookBridge({ outboundRenderUrl: e.target.value })}
            placeholder="https://your-r2-site.com/api/webhook/gpt-image"
            className="bg-zinc-900"
          />
        </FormField>

        <FormField label={t.automation.webhooks.outboundVideoRenderLabel} compact>
          <Input
            type="url"
            size="md"
            value={webhookBridge?.outboundVideoRenderUrl ?? ''}
            onChange={(e) => void updateWebhookBridge({ outboundVideoRenderUrl: e.target.value })}
            placeholder="https://your-r2-site.com/api/webhook/meta-ai-video"
            className="bg-zinc-900"
          />
        </FormField>

        <FormField label={t.automation.webhooks.outboundPublishLabel} compact>
          <Input
            type="url"
            size="md"
            value={webhookBridge?.outboundPublishUrl ?? ''}
            onChange={(e) => void updateWebhookBridge({ outboundPublishUrl: e.target.value })}
            placeholder="https://n8n.your-domain.com/webhook/persona-os-publish"
            className="bg-zinc-900"
          />
        </FormField>

        <FormField label={t.automation.webhooks.inboundCallbackUrlLabel} compact>
          <div className="flex items-center gap-1.5">
            <Input
              type="text"
              size="md"
              mono
              readOnly
              value={callbackUrl}
              className="bg-zinc-900/70 text-[11px] text-zinc-300"
            />
            <IconButton
              aria-label={t.common.copy}
              title={t.common.copy}
              variant="outline"
              size="md"
              onClick={() => void handleCopy(callbackUrl, 'Callback URL')}
              icon={<Copy className="h-3.5 w-3.5" />}
              className="border-zinc-700 bg-zinc-900"
            />
          </div>
        </FormField>

        <FormField label={t.automation.webhooks.signingSecretLabel} compact>
          <Input
            type="password"
            size="md"
            mono
            value={automationSecrets.webhookSigningSecret ?? ''}
            onChange={(e) =>
              void updateAutomationSecrets({ webhookSigningSecret: e.target.value })
            }
            placeholder="whsec_..."
            className="bg-zinc-900"
          />
        </FormField>

        <FormField label={t.automation.webhooks.inboundTokenLabel} compact>
          <Input
            type="password"
            size="md"
            mono
            value={automationSecrets.inboundCallbackToken ?? ''}
            onChange={(e) =>
              void updateAutomationSecrets({ inboundCallbackToken: e.target.value })
            }
            placeholder="cb_..."
            className="bg-zinc-900"
          />
        </FormField>
      </section>
    </>
  );
}
