import { useState } from 'react';
import { Copy, Download, KeyRound, RefreshCw, Send, Trash2, Webhook, Workflow } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { downloadN8nWorkflowBlueprint } from '../../utils/automation/webhookBridgeService';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Badge, Button, EmptyState, FormField, IconButton, Input } from '../ui';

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
  const openSettingsModal = usePersonaStore((s) => s.openSettingsModal);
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
        <section className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              <Webhook className="h-4 w-4 text-cyan-400" />
              {t.automation.webhooks.bridgeHeading}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => openSettingsModal('webhooks')}>
                {t.settings.webhookSetup.openGuide}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void testWebhookBridgeNow()}
                leftIcon={<Send className="h-3.5 w-3.5 text-cyan-400" />}
                className="border-zinc-700 text-zinc-200"
              >
                {t.automation.webhooks.testPingButton}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void syncInboundWebhookEventsNow()}
                leftIcon={<RefreshCw className="h-3.5 w-3.5 text-emerald-400" />}
                className="border-zinc-700 text-zinc-200"
              >
                {t.automation.webhooks.syncEventsButton}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleDownloadN8n}
                leftIcon={<Download className="h-3.5 w-3.5" />}
              >
                {t.automation.webhooks.exportN8nButton}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <FormField label={t.automation.webhooks.outboundPublishLabel} compact>
              <Input
                type="url"
                size="md"
                value={webhookBridge?.outboundPublishUrl ?? ''}
                onChange={(e) => void updateWebhookBridge({ outboundPublishUrl: e.target.value })}
                placeholder="https://n8n.your-domain.com/webhook/persona-os-publish"
              />
            </FormField>

            <FormField label={t.automation.webhooks.outboundRenderLabel} compact>
              <Input
                type="url"
                size="md"
                value={webhookBridge?.outboundRenderUrl ?? ''}
                onChange={(e) => void updateWebhookBridge({ outboundRenderUrl: e.target.value })}
                placeholder="https://your-r2-site.com/api/webhook/gpt-image"
              />
            </FormField>

            <FormField label={t.automation.webhooks.outboundVideoRenderLabel} compact>
              <Input
                type="url"
                size="md"
                value={webhookBridge?.outboundVideoRenderUrl ?? ''}
                onChange={(e) =>
                  void updateWebhookBridge({ outboundVideoRenderUrl: e.target.value })
                }
                placeholder="https://your-r2-site.com/api/webhook/meta-ai-video"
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
                  className="bg-zinc-950/70 text-[11px] text-zinc-300"
                />
                <IconButton
                  aria-label={t.automation.webhooks.copyButton}
                  title={t.automation.webhooks.copyButton}
                  variant="outline"
                  size="md"
                  onClick={() => void handleCopy(callbackUrl, 'Callback URL')}
                  icon={<Copy className="h-3.5 w-3.5" />}
                  className="border-zinc-700 bg-zinc-900"
                />
              </div>
            </FormField>

            <FormField label={t.automation.webhooks.inboundTokenLabel} compact>
              <div className="flex items-center gap-1.5">
                <Input
                  type="password"
                  size="md"
                  mono
                  value={automationSecrets.inboundCallbackToken}
                  onChange={(e) =>
                    void updateAutomationSecrets({ inboundCallbackToken: e.target.value })
                  }
                  className="text-[11px] text-zinc-200"
                />
                <IconButton
                  aria-label={t.automation.webhooks.copyButton}
                  title={t.automation.webhooks.copyButton}
                  variant="outline"
                  size="md"
                  onClick={() =>
                    void handleCopy(automationSecrets.inboundCallbackToken, 'Inbound Bearer Token')
                  }
                  icon={<Copy className="h-3.5 w-3.5" />}
                  className="border-zinc-700 bg-zinc-900"
                />
              </div>
            </FormField>
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
          <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
            <KeyRound className="h-4 w-4 text-amber-400" />
            {t.automation.webhooks.providerKeysHeading}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            <FormField label={t.automation.webhooks.falKeyLabel} compact>
              <Input
                type="password"
                size="sm"
                value={automationSecrets.falKey}
                onChange={(e) => void updateAutomationSecrets({ falKey: e.target.value })}
                placeholder="fal_..."
              />
            </FormField>
            <FormField label={t.automation.webhooks.replicateTokenLabel} compact>
              <Input
                type="password"
                size="sm"
                value={automationSecrets.replicateToken}
                onChange={(e) => void updateAutomationSecrets({ replicateToken: e.target.value })}
                placeholder="r8_..."
              />
            </FormField>
            <FormField label={t.automation.webhooks.customWebhookTokenLabel} compact>
              <Input
                type="password"
                size="sm"
                value={automationSecrets.customWebhookToken}
                onChange={(e) =>
                  void updateAutomationSecrets({ customWebhookToken: e.target.value })
                }
                placeholder="Bearer ..."
              />
            </FormField>
            <FormField label={t.automation.webhooks.signingSecretLabel} compact>
              <Input
                type="password"
                size="sm"
                value={automationSecrets.webhookSigningSecret}
                onChange={(e) =>
                  void updateAutomationSecrets({ webhookSigningSecret: e.target.value })
                }
                placeholder="whsec_..."
              />
            </FormField>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              <Workflow className="h-4 w-4 text-cyan-400" />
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
                    className="mt-0.5 h-4 w-4 accent-cyan-500"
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
              <Button
                variant="outline"
                size="xs"
                disabled={automationLogs.length === 0}
                onClick={() => setConfirmClearLogsOpen(true)}
                leftIcon={<Trash2 className="h-3 w-3" />}
                className="text-zinc-400"
              >
                {t.automation.webhooks.clearLogs}
              </Button>
            </div>

            {automationLogs.length === 0 ? (
              <EmptyState compact description={t.automation.webhooks.emptyLogs} />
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
                      <Badge mono>{new Date(log.createdAt).toLocaleTimeString()}</Badge>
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
