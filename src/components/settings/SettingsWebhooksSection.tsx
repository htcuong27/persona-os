import { Copy, Download, RefreshCw, Send, Webhook } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { downloadN8nWorkflowBlueprint } from '../../utils/automation/webhookBridgeService';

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
          <button
            type="button"
            onClick={() => void testWebhookBridgeNow()}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
          >
            <Send className="h-3 w-3 text-cyan-400" />
            {t.automation.webhooks.testPingButton}
          </button>
          <button
            type="button"
            onClick={() => void syncInboundWebhookEventsNow()}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-zinc-800"
          >
            <RefreshCw className="h-3 w-3 text-emerald-400" />
            {t.automation.webhooks.syncEventsButton}
          </button>
          <button
            type="button"
            onClick={handleDownloadN8n}
            className="inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2.5 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-cyan-400"
          >
            <Download className="h-3 w-3" />
            {t.automation.webhooks.exportN8nButton}
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-3.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 md:grid-cols-2">
        <label className="space-y-1 text-xs">
          <span className="text-zinc-400">{t.automation.webhooks.outboundRenderLabel}</span>
          <input
            type="url"
            value={webhookBridge?.outboundRenderUrl ?? ''}
            onChange={(e) => void updateWebhookBridge({ outboundRenderUrl: e.target.value })}
            placeholder="https://your-r2-site.com/api/webhook/gpt-image"
            className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="text-zinc-400">{t.automation.webhooks.outboundVideoRenderLabel}</span>
          <input
            type="url"
            value={webhookBridge?.outboundVideoRenderUrl ?? ''}
            onChange={(e) => void updateWebhookBridge({ outboundVideoRenderUrl: e.target.value })}
            placeholder="https://your-r2-site.com/api/webhook/meta-ai-video"
            className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="text-zinc-400">{t.automation.webhooks.outboundPublishLabel}</span>
          <input
            type="url"
            value={webhookBridge?.outboundPublishUrl ?? ''}
            onChange={(e) => void updateWebhookBridge({ outboundPublishUrl: e.target.value })}
            placeholder="https://n8n.your-domain.com/webhook/persona-os-publish"
            className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
          />
        </label>

        <div className="space-y-1 text-xs">
          <span className="text-zinc-400">{t.automation.webhooks.inboundCallbackUrlLabel}</span>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              readOnly
              value={callbackUrl}
              className="w-full rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-2 font-mono-code text-[11px] text-zinc-300"
            />
            <button
              type="button"
              onClick={() => void handleCopy(callbackUrl, 'Callback URL')}
              className="rounded-md border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 hover:bg-zinc-800"
              title={t.common.copy}
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <label className="space-y-1 text-xs">
          <span className="text-zinc-400">{t.automation.webhooks.signingSecretLabel}</span>
          <input
            type="password"
            value={automationSecrets.webhookSigningSecret ?? ''}
            onChange={(e) =>
              void updateAutomationSecrets({ webhookSigningSecret: e.target.value })
            }
            placeholder="whsec_..."
            className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="text-zinc-400">{t.automation.webhooks.inboundTokenLabel}</span>
          <input
            type="password"
            value={automationSecrets.inboundCallbackToken ?? ''}
            onChange={(e) =>
              void updateAutomationSecrets({ inboundCallbackToken: e.target.value })
            }
            placeholder="cb_..."
            className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono-code text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
          />
        </label>
      </section>
    </>
  );
}
