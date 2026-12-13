import type { Activity, ChannelPublishEntry } from '../types/models';

export function localSchedule(value?: string): string {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function validPostLink(value?: string): boolean {
  return Boolean(value && URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol));
}

export function channelIssue(entry: ChannelPublishEntry, output: Activity['outputVideo']) {
  if (entry.status === 'scheduled') {
    if (!output) return 'needsOutput';
    if (!localSchedule(entry.scheduledAt)) return 'needsDate';
  }
  if (entry.status === 'published' && !validPostLink(entry.postUrl)) return 'needsUrl';
}

export function locksVideo(entry: ChannelPublishEntry) {
  return entry.status === 'scheduled' || entry.delivery === 'cloud' ||
    entry.delivery === 'accepted' || entry.delivery === 'unknown';
}

export function isReminderDue(entry: ChannelPublishEntry, now: number) {
  return entry.status === 'scheduled' && !entry.delivery && Boolean(entry.scheduledAt) &&
    Date.parse(entry.scheduledAt ?? '') <= now;
}
