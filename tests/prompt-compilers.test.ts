import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CompilerTarget } from '../src/types/models';
import { COMPILER_METADATA, compileShotPrompt } from '../src/utils/compilers';
import { buildReferenceBoardSlots } from '../src/utils/referenceBoard';
import { identity, persona, vaultItems, makeShot, makeActivity } from './fixtures';

test('all 7 dual prompt compilers produce non-empty prompts with shot action', () => {
  const targets = Object.keys(COMPILER_METADATA) as CompilerTarget[];
  assert.equal(targets.length, 7);
  const shot = makeShot('s1');
  for (const target of targets) {
    const out = compileShotPrompt(target, {
      personaName: persona.name,
      identity,
      shot,
      resolvedVaultItems: vaultItems,
      aspectRatio: '9:16',
    });
    assert.ok(out.prompt.length > 20, `${target} prompt too short`);
    assert.ok(out.prompt.includes('iced latte'), `${target} missing shot action`);
    assert.equal(out.target, target);
  }
});

test('all 7 compilers sync @Ref1..@RefN tags with Reference Board and respect includeRefTags flag', () => {
  const shot = makeShot('s-ref', {
    action: 'Lifts iced matcha latte with a warm smile',
  });
  const act = makeActivity({ shots: [shot] });
  const slots = buildReferenceBoardSlots(persona, act, shot, vaultItems);
  const resolvedVaultItems = slots.map((s) => s.item);

  assert.ok(slots.length >= 2);
  assert.equal(slots[0].slot, '@Ref1');

  const targets = Object.keys(COMPILER_METADATA) as Array<keyof typeof COMPILER_METADATA>;
  for (const target of targets) {
    const withTags = compileShotPrompt(target, {
      personaName: persona.name,
      identity: persona.identity,
      shot,
      resolvedVaultItems,
      aspectRatio: act.aspectRatio,
      includeRefTags: true,
    });
    assert.ok(withTags.prompt.includes('@Ref1'), `expected @Ref1 in ${target} prompt`);
    assert.ok(
      withTags.hints.some((h) => h.includes('Reference Board Slots:') && h.includes('@Ref1')),
      `expected Reference Board Slots hint in ${target}`,
    );

    const withoutTags = compileShotPrompt(target, {
      personaName: persona.name,
      identity: persona.identity,
      shot,
      resolvedVaultItems,
      aspectRatio: act.aspectRatio,
      includeRefTags: false,
    });
    assert.equal(withoutTags.prompt.includes('@Ref1'), false, `expected no @Ref1 in ${target}`);
  }
});
