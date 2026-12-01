import { useState } from 'react';
import { Copy, Download, KeyRound, RefreshCw, Send, Trash2, Webhook, Workflow } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { downloadN8nWorkflowBlueprint } from '../../utils/automation/webhookBridgeService';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function WebhookAndRulesPanel() {
  const persona = usePersonaStore(selectActivePersona);
  const webhookBridge = usePersonaStore((s) => s.webhookBridge);
  const automationSecrets = usePersonaStore((s) => s.automationSecrets);
  const automationRules = usePersonaStore((s) => s.automationRules);
  const automationLogs = usePersonaStore((s) => s.automationLogs);
  const updateWebhookBridge = usePersonaStore((s) => s.updateWebhookBridge);
  const updateAutomationSecrets = usePersonaStore((s) => s.updateAutomationSecrets);
  const toggleAutomationRule = usePersonaStore((s) => s.toggleAutomationRule);
  const testWebhookBridgeNow = usePersonaStore((s) => s.testWebhookBridgeNow);
  const syncInboundWebhookEventsNow = usePersonaStore((s) => s.syncInboundWebhookEventsNow);
  const clearAutomationLogs = usePersonaStore((s) => s.clearAutomationLogs);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [confirmClearLogsOpen, setConfirmClearLogsOpen] = useState(false);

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
      <div className="space-y-6">
        {/* Webhook Bridge */}
        <section className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              <Webhook className="h-4 w-4 text-indigo-400" />
              {t.automation.webhooks.bridgeHeading}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void testWebhookBridgeNow()}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
              >
                <Send className="h-3.5 w-3.5 text-indigo-400" />
                {t.automation.webhooks.testPingButton}
              </button>
              <button
                type="button"
                onClick={() => void syncInboundWebhookEventsNow()}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
              >
                <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
                {t.automation.webhooks.syncEventsButton}
              </button>
              <button
                type="button"
                onClick={handleDownloadN8n}
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Download className="h-3.5 w-3.5" />
                {t.automation.webhooks.exportN8nButton}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.outboundPublishLabel}</span>
              <input
                type="url"
                value={webhookBridge?.outboundPublishUrl ?? ''}
                onChange={(e) => void updateWebhookBridge({ outboundPublishUrl: e.target.value })}
                placeholder="https://n8n.your-domain.com/webhook/persona-os-publish"
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.outboundRenderLabel}</span>
              <input
                type="url"
                value={webhookBridge?.outboundRenderUrl ?? ''}
                onChange={(e) => void updateWebhookBridge({ outboundRenderUrl: e.target.value })}
                placeholder="https://your-r2-site.com/api/webhook/gpt-image"
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.outboundVideoRenderLabel}</span>
              <input
                type="url"
                value={webhookBridge?.outboundVideoRenderUrl ?? ''}
                onChange={(e) =>
                  void updateWebhookBridge({ outboundVideoRenderUrl: e.target.value })
                }
                placeholder="https://your-r2-site.com/api/webhook/meta-ai-video"
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </label>

            <div className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.inboundCallbackUrlLabel}</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={callbackUrl}
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950/70 px-3 py-2 font-mono-code text-[11px] text-zinc-300"
                />
                <button
                  type="button"
                  onClick={() => void handleCopy(callbackUrl, 'Callback URL')}
                  className="shrink-0 rounded-md border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 hover:bg-zinc-800"
                  title={t.automation.webhooks.copyButton}
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.inboundTokenLabel}</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="password"
                  value={automationSecrets.inboundCallbackToken}
                  onChange={(e) =>
                    void updateAutomationSecrets({ inboundCallbackToken: e.target.value })
                  }
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono-code text-[11px] text-zinc-200 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(automationSecrets.inboundCallbackToken, 'Inbound Bearer Token')
                  }
                  className="shrink-0 rounded-md border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 hover:bg-zinc-800"
                  title={t.automation.webhooks.copyButton}
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Local-Only Render Provider BYOK Keys */}
        <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
            <KeyRound className="h-4 w-4 text-amber-400" />
            {t.automation.webhooks.providerKeysHeading}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.falKeyLabel}</span>
              <input
                type="password"
                value={automationSecrets.falKey}
                onChange={(e) => void updateAutomationSecrets({ falKey: e.target.value })}
                placeholder="fal_..."
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.replicateTokenLabel}</span>
              <input
                type="password"
                value={automationSecrets.replicateToken}
                onChange={(e) => void updateAutomationSecrets({ replicateToken: e.target.value })}
                placeholder="r8_..."
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.customWebhookTokenLabel}</span>
              <input
                type="password"
                value={automationSecrets.customWebhookToken}
                onChange={(e) =>
                  void updateAutomationSecrets({ customWebhookToken: e.target.value })
                }
                placeholder="Bearer ..."
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400">{t.automation.webhooks.signingSecretLabel}</span>
              <input
                type="password"
                value={automationSecrets.webhookSigningSecret}
                onChange={(e) =>
                  void updateAutomationSecrets({ webhookSigningSecret: e.target.value })
                }
                placeholder="whsec_..."
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </label>
          </div>
        </section>

        {/* Pipeline Rules & Audit Logs */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              <Workflow className="h-4 w-4 text-indigo-400" />
              {t.automation.webhooks.rulesHeading}
            </h2>
            <div className="space-y-2">
              {automationRules.map((rule) => (
                <label
                  key={rule.id}
                  className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-zinc-800/70 bg-zinc-950/60 p-3 hover:border-zinc-700"
                >
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-zinc-200">{rule.title}</p>
                    <p className="text-[11px] text-zinc-500">{rule.actionDescription}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(e) => void toggleAutomationRule(rule.id, e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-indigo-500"
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
                {t.automation.webhooks.logsHeading}
              </h2>
              <button
                type="button"
                disabled={automationLogs.length === 0}
                onClick={() => setConfirmClearLogsOpen(true)}
                className="inline-flex items-center gap-1 rounded border border-zinc-800 px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200 disabled:opacity-40"
              >
                <Trash2 className="h-3 w-3" />
                {t.automation.webhooks.clearLogs}
              </button>
            </div>

            {automationLogs.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">
                {t.automation.webhooks.emptyLogs}
              </p>
            ) : (
              <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                {automationLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-medium ${
                          log.level === 'error'
                            ? 'text-rose-400'
                            : log.level === 'warning'
                              ? 'text-amber-300'
                              : log.level === 'success'
                                ? 'text-emerald-400'
                                : 'text-zinc-200'
                        }`}
                      >
                        {log.title}
                      </span>
                      <span className="font-mono-code text-[10px] text-zinc-500">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-400">{log.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearLogsOpen}
        title={t.automation.webhooks.confirmClearLogsTitle}
        description={t.automation.webhooks.confirmClearLogsDesc}
        confirmLabel={t.automation.webhooks.clearLogs}
        onConfirm={() => {
          setConfirmClearLogsOpen(false);
          void clearAutomationLogs();
        }}
        onCancel={() => setConfirmClearLogsOpen(false)}
      />
    </>
  );
}
