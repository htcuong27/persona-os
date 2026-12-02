import type { Persona } from '../../types/models';

/**
 * Generates and downloads a ready-to-import n8n workflow JSON connecting
 * Persona OS Outbound Publish Webhook -> 4-Platform Switch -> Inbound Metrics Callback.
 */
export function downloadN8nWorkflowBlueprint(
  persona: Persona,
  inboundToken: string,
): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-persona-os.pages.dev';
  const callbackUrl = `${origin}/api/webhooks/callback`;

  const workflow = {
    name: `Persona OS V4 Auto-Publisher — ${persona.name}`,
    nodes: [
      {
        id: 'persona-os-trigger',
        name: 'Persona OS Publish Webhook',
        type: 'n8n-nodes-base.webhook',
        typeVersion: 2,
        position: [240, 300],
        parameters: {
          httpMethod: 'POST',
          path: `persona-os-${persona.id.slice(-6)}`,
          responseMode: 'onReceived',
        },
      },
      {
        id: 'platform-router',
        name: 'Route By Platform',
        type: 'n8n-nodes-base.switch',
        typeVersion: 3,
        position: [520, 300],
        parameters: {
          rules: {
            values: [
              { outputKey: 'tiktok', conditions: { string: [{ value1: '={{$json.body.platform}}', value2: 'tiktok' }] } },
              { outputKey: 'instagram', conditions: { string: [{ value1: '={{$json.body.platform}}', value2: 'instagram' }] } },
              { outputKey: 'youtube', conditions: { string: [{ value1: '={{$json.body.platform}}', value2: 'youtube' }] } },
              { outputKey: 'facebook', conditions: { string: [{ value1: '={{$json.body.platform}}', value2: 'facebook' }] } },
            ],
          },
        },
      },
      {
        id: 'persona-os-callback',
        name: 'Send Published Status & Metrics Back to Persona OS',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [860, 300],
        parameters: {
          method: 'POST',
          url: callbackUrl,
          sendHeaders: true,
          headerParameters: {
            parameters: [
              { name: 'Authorization', value: `Bearer ${inboundToken}` },
              { name: 'Content-Type', value: 'application/json' },
            ],
          },
          sendBody: true,
          specifyBody: 'json',
          jsonBody: JSON.stringify(
            {
              eventType: 'metrics_update',
              personaId: '={{$json.body.personaId}}',
              activityId: '={{$json.body.activityId}}',
              platform: '={{$json.body.platform}}',
              status: 'published',
              postUrl: 'https://example.com/post-url',
              performance: {
                views: 12000,
                likes: 950,
                comments: 42,
                shares: 38,
                saves: 210,
                affiliateOrders: 5,
              },
            },
            null,
            2,
          ),
        },
      },
    ],
    connections: {
      'Persona OS Publish Webhook': {
        main: [[{ node: 'Route By Platform', type: 'main', index: 0 }]],
      },
      'Route By Platform': {
        main: [
          [{ node: 'Send Published Status & Metrics Back to Persona OS', type: 'main', index: 0 }],
          [{ node: 'Send Published Status & Metrics Back to Persona OS', type: 'main', index: 0 }],
          [{ node: 'Send Published Status & Metrics Back to Persona OS', type: 'main', index: 0 }],
          [{ node: 'Send Published Status & Metrics Back to Persona OS', type: 'main', index: 0 }],
        ],
      },
    },
  };

  const blob = new Blob([JSON.stringify(workflow, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const fileName = `persona-os-n8n-blueprint-${persona.id.slice(-6)}.json`;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return fileName;
}
