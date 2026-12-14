import type { CopilotTranslations } from '../../i18n/types/copilot';

export function copilotErrorMessage(message: string, labels: CopilotTranslations['copilot']): string {
  const code = message.match(/^Qwen local: (\w+)$/)?.[1];
  if (code === 'inconsistent' || code === 'busy' || code === 'timeout' || code === 'invalid' || code === 'length') return labels[code];
  if (code === 'offline') return labels.qwen35.offline;
  return message;
}
