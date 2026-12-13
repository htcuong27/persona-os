import assert from 'node:assert/strict';
import { test } from 'node:test';
import { channelIssue, isReminderDue, localSchedule, locksVideo } from '../src/utils/publishing';
import { createDefaultAutomationSecrets, createDefaultWebhookBridge } from '../src/utils/automation/defaults';
import { dispatchChannelWebhook, scheduleCloudChannelWebhook } from '../src/utils/automation/webhookBridgeService';
import { makeActivity, persona } from './fixtures';

test('Scheduled and published entries require output, date and post URL respectively', () => {
  const entry = makeActivity().publishing.youtube;
  const video = { fileName: 'clip.mp4', relativePath: 'clip.mp4' };
  entry.status = 'scheduled';
  assert.ok(locksVideo(entry));
  assert.equal(channelIssue(entry, undefined), 'needsOutput');
  assert.equal(channelIssue(entry, video), 'needsDate');
  entry.scheduledAt = '2027-01-01T00:30';
  assert.equal(channelIssue(entry, video), undefined);
  entry.status = 'published';
  for (const postUrl of [undefined, 'file:///clip', 'bad']) {
    assert.equal(channelIssue({ ...entry, postUrl }, video), 'needsUrl');
  }
  assert.equal(channelIssue({ ...entry, postUrl: 'https://example.org/post' }, undefined), undefined);
  assert.ok(locksVideo({ ...entry, status: 'pending', delivery: 'unknown' }));
});

test('ISO UTC and legacy local timestamps show the same time across midnight', () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = 'Asia/Ho_Chi_Minh';
    assert.equal(localSchedule('2026-12-31T17:30:00Z'), '2027-01-01T00:30');
    assert.equal(localSchedule('2027-01-01T00:30'), '2027-01-01T00:30');
    assert.equal(localSchedule('bad'), '');
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test('Cloud requires a receipt and ambiguous dispatch never falls back to direct POST', async () => {
  const params = {
    persona, activity: makeActivity(), platform: 'youtube' as const,
    webhookBridge: { ...createDefaultWebhookBridge(persona.id), outboundPublishUrl: 'https://example.invalid' },
    secrets: createDefaultAutomationSecrets(), scheduledAt: '2099-01-01T00:00:00Z',
  };
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json({ ok: false }, { status: 501 });
    assert.equal((await scheduleCloudChannelWebhook(params)).ok, false);
    globalThis.fetch = async () => Response.json({ ok: true });
    assert.equal((await scheduleCloudChannelWebhook(params)).ok, false);
    globalThis.fetch = async () => Response.json({ ok: true, dispatchId: 'id' });
    assert.equal((await scheduleCloudChannelWebhook(params)).ok, true);
    globalThis.fetch = async () => { throw new Error('offline'); };
    assert.ok((await scheduleCloudChannelWebhook(params)).uncertain);
    assert.ok((await dispatchChannelWebhook(params)).uncertain);
    let calls = 0;
    globalThis.fetch = async () => { calls++; return new Response(null, { status: 401 }); };
    assert.equal((await dispatchChannelWebhook(params)).ok, false);
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test('Only a due manual schedule triggers an in-app reminder', () => {
  const entry = makeActivity().publishing.youtube;
  entry.status = 'scheduled';
  entry.scheduledAt = '2027-01-01T00:30:00Z';
  const due = Date.parse(entry.scheduledAt);
  assert.equal(isReminderDue(entry, due - 1), false);
  assert.equal(isReminderDue(entry, due), true);
  assert.equal(isReminderDue({ ...entry, delivery: 'cloud' }, due), false);
  assert.equal(isReminderDue({ ...entry, status: 'published' }, due), false);
  assert.equal(isReminderDue({ ...entry, scheduledAt: 'bad' }, due), false);
});
