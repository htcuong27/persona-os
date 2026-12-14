import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyStoryboard, episodeContext, includesNames } from '../src/utils/copilot/episodeContext';
import { groundedTags, pendingChannels } from '../src/utils/copilot/channelDrafts';
import { persona, makeActivity, makeShot, vaultItems, makeFinalTake } from './fixtures';

test('Qwen carries selected references, arc and past memory without private notes or another persona', () => {
  const episode = makeActivity({ attachedVaultItemIds: ['v_loc', 'other'], storyArcId: 'arc', shots: [] });
  const memory = { personaId: persona.id, date: episode.date, id: 'one', title: 'Last time', content: 'old kiln', createdAt: 1, updatedAt: 1 };
  const ctx = episodeContext(persona, {
    activities: [], vaultItems: [...vaultItems.map(v => ({ ...v, notes: 'SECRET' })),
      { ...vaultItems[0], id: 'other', personaId: 'p2', name: 'FOREIGN' }],
    storyArcs: [{ id: 'arc', personaId: persona.id, title: 'Kiln', description: 'Arc story', status: 'active', color: 'indigo', createdAt: 1, updatedAt: 1 }],
    continuityEntries: [memory, { ...memory, date: '2099-01-01', content: 'FUTURE' }, { ...memory, storyArcId: 'else', content: 'UNRELATED' }],
  }, episode);
  assert.match(ctx.prompt, /Saigon Cafe/);
  assert.match(ctx.prompt, /old kiln/);
  assert.match(ctx.prompt, /Arc story/);
  assert.ok(ctx.prompt.includes(persona.identity.faceAndHair));
  assert.doesNotMatch(ctx.prompt, /SECRET|FOREIGN|FUTURE|UNRELATED|Cream Trench/);
  assert.ok(includesNames('SAIGON CAFE', ctx.names));
  assert.ok(!includesNames('a different cafe', ctx.names));
});

test('only untouched legacy placeholders and empty episodes qualify for four new shots', () => {
  const blank = makeShot('old', { title: 'Mở đầu', durationSec: 4, characterSheetIds: [], vaultItemIds: [],
    cameraAngle: 'eye-level', cameraMotion: 'handheld', lighting: 'natural-daylight', action: '', audioDialogue: '' });
  assert.ok(emptyStoryboard(makeActivity({ shots: [] })));
  assert.ok(emptyStoryboard(makeActivity({ shots: [blank] })));
  for (const patch of [{ updatedAt: 2 }, { title: 'Custom' }, { action: 'Edited' }, { keyframeImageId: 'image' },
    { vaultItemIds: ['ref'] }, { takes: [makeFinalTake()] }, { promptOverrides: { flux: 'custom' } }]) {
    assert.ok(!emptyStoryboard(makeActivity({ shots: [{ ...blank, ...patch }] })));
  }
});

test('only grounded unique tags and pending channels are used', () => {
  assert.equal(groundedTags('Hội An, #hoian #thucpham #Mây17', 'An Nhiên tại Hội An, Mây 17', 'An Nhiên'), '#hoian #Mây17 #AnNhiên');
  const a = makeActivity();
  a.publishing.facebook.status = 'published';
  a.publishing.instagram.delivery = 'unknown';
  a.publishing.youtube.status = 'scheduled';
  assert.deepEqual(pendingChannels(a, []), ['tiktok']);
});

test('asset names tolerate accents in decomposed form and reject conflicting product numbers', () => {
  assert.ok(includesNames('Bình Mây 17'.normalize('NFD'), ['bình mây 17']));
  assert.ok(!includesNames('Bình Mây 17 rồi đổi sang Mây 19', ['Bình Mây 17']));
  assert.ok(!includesNames('Nhẫn Sao 230', ['Nhẫn Sao 23']));
});
