import { useState } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { Activity, SocialPlatform } from '../../types/models';
import { draftPosts, pendingChannels } from '../../utils/copilot/channelDrafts';
import { QwenDraft } from '../copilot/QwenDraft';
import { Select } from '../ui';

export function ChannelQwenDraft({ activity, platform, disabled }: {
  activity: Activity; platform: SocialPlatform; disabled: boolean;
}) {
  const [scope, setScope] = useState('one');
  const jobs = usePersonaStore(s => s.automationJobs);
  const { t, language } = useTranslation();
  const available = pendingChannels(activity, jobs);
  if (!available.includes(platform)) return null;
  const targets = scope === 'all' ? available : [platform];
  return <div className="flex flex-wrap items-center gap-2">
    {available.length > 1 && <div className="min-w-0 flex-1">
      <Select size="sm" aria-label={t.v3.copilot.destinations} value={scope} onChange={setScope}
        options={[
          { value: 'one', label: t.publishing.platforms[platform] },
          { value: 'all', label: t.v3.copilot.allDrafts + ' (' + available.length + ')' },
        ]} />
    </div>}
    <QwenDraft label={t.v3.copilot.post} disabled={disabled} generate={async persona => {
      const state = usePersonaStore.getState();
      const drafts = await draftPosts(persona, activity, state, targets, language);
      return {
        text: drafts.map(d => [t.publishing.platforms[d.platform], d.hook, d.caption, d.hashtags].join('\n')).join('\n\n'),
        apply: () => state.applyChannelDrafts(activity, drafts),
      };
    }} />
  </div>;
}
