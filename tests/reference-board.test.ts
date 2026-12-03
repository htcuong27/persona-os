import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReferenceBoardSlots,
  validateShotForImageWebhook,
  validateShotForVideoWebhook,
} from '../src/utils/referenceBoard';
import { persona, vaultItems, makeShot, makeActivity } from './fixtures';

test('referenceBoard slots and 2-stage GPT/Meta AI webhook hard gates enforce single R2 image + negativePrompt', () => {
  const shot = makeShot('s1', {
    characterSheetIds: [],
    action: 'Pours iced matcha latte slowly by the sunlit window',
    negativePrompt: 'blurry face, extra fingers',
  });
  const act = makeActivity({ shots: [shot] });

  const slots = buildReferenceBoardSlots(persona, act, shot, vaultItems);
  assert.ok(slots.length >= 2);
  assert.equal(slots[0].slot, '@Ref1');
  assert.equal(slots[0].item.type, 'character-sheet');
  assert.equal(slots[0].source, 'persona-default');

  // Gate 1: Image webhook requires both prompt and negativePrompt
  assert.equal(validateShotForImageWebhook('Valid prompt', '').ready, false);
  assert.deepEqual(validateShotForImageWebhook('Valid prompt', '').missing, ['negativePrompt']);
  assert.equal(validateShotForImageWebhook('Valid prompt', 'blurry, watermark').ready, true);

  // Gate 2: Video webhook blocks when R2 image is missing
  const blockedNoImage = validateShotForVideoWebhook(shot, 'Compiled video prompt', 'blurry face');
  assert.equal(blockedNoImage.ready, false);
  assert.deepEqual(blockedNoImage.missing, ['image']);

  // Gate 2: Video webhook blocks when negativePrompt is missing even if R2 image is saved
  const shotWithR2 = makeShot('s2', {
    remoteKeyframeUrl: 'https://cdn.example.com/r2/shot_s2.png',
    action: 'Smiles warmly while holding coffee cup',
    negativePrompt: '',
  });
  const blockedNoNeg = validateShotForVideoWebhook(shotWithR2, 'Compiled video prompt', '');
  assert.equal(blockedNoNeg.ready, false);
  assert.deepEqual(blockedNoNeg.missing, ['negativePrompt']);

  // Gate 2: Passes when 1 R2 image is saved AND complete script + negativePrompt exist
  const readyGate = validateShotForVideoWebhook(
    shotWithR2,
    'Compiled video prompt',
    'morphing faces, jittery camera',
  );
  assert.equal(readyGate.ready, true);
  assert.equal(readyGate.sourceImageUrl, 'https://cdn.example.com/r2/shot_s2.png');
  assert.equal(readyGate.missing.length, 0);
});
