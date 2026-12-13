import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Check,
  Copy,
  Film,
  Image as ImageIcon,
  Pencil,
  RotateCcw,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { resolveEffectiveVaultItems } from '../../store/helpers';
import { usePersonaStore } from '../../store/usePersonaStore';
import type {
  Activity,
  ActivityShot,
  CompilerMode,
  CompilerTarget,
  Persona,
  VaultItem,
} from '../../types/models';
import { COMPILER_METADATA, compileShotPrompt } from '../../utils/compilers';
import { buildReferenceBoardSlots } from '../../utils/referenceBoard';
import { Badge, Button, Textarea } from '../ui';

export interface ActiveCompiledPrompt {
  mode: CompilerMode;
  target: CompilerTarget;
  promptText: string;
  negativePrompt?: string;
}

interface DualPromptCompilerPanelProps {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  vaultItems: VaultItem[];
  onQuickSaveTake?: (compiled: ActiveCompiledPrompt) => void;
  onTriggerSaveTake: (compiled: ActiveCompiledPrompt) => void;
}

function renderHighlightedPrompt(promptText: string): ReactNode {
  const parts = promptText.split(/(@Ref\d+)/g);
  return parts.map((part, idx) => {
    if (/^@Ref\d+$/.test(part)) {
      return (
        <span
          key={`${part}-${idx}`}
          className="inline-block rounded bg-cyan-500/20 px-1 py-0.25 font-semibold text-cyan-300 ring-1 ring-cyan-500/40"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

export const DualPromptCompilerPanel = memo(function DualPromptCompilerPanel({
  persona,
  activity,
  shot,
  vaultItems,
  onQuickSaveTake,
  onTriggerSaveTake,
}: DualPromptCompilerPanelProps) {
  const activeCompilerMode = usePersonaStore((s) => s.activeCompilerMode);
  const setActiveCompilerMode = usePersonaStore((s) => s.setActiveCompilerMode);
  const setShotPromptOverride = usePersonaStore((s) => s.setShotPromptOverride);
  const clearShotPromptOverride = usePersonaStore((s) => s.clearShotPromptOverride);
  const enqueueShotRender = usePersonaStore((s) => s.enqueueShotRender);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [copiedKey, setCopiedKey] = useState<'main' | 'negative' | null>(null);
  const renderProvider = usePersonaStore((s) => activeCompilerMode === 'video'
    ? s.automationConfig?.videoRenderProvider : s.automationConfig?.imageRenderProvider);
  const manual = !renderProvider || renderProvider === 'mock-render';
  const [isRenderingShot, setIsRenderingShot] = useState(false);
  const [includeRefTags, setIncludeRefTags] = useState(true);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    },
    [],
  );

  const activeTarget: CompilerTarget =
    activeCompilerMode === 'image' ? persona.defaultImageCompiler : persona.defaultVideoCompiler;

  const resolvedVaultItems = useMemo(
    () => resolveEffectiveVaultItems(persona, activity, shot, vaultItems),
    [persona, activity, shot, vaultItems],
  );

  const refSlots = useMemo(
    () => buildReferenceBoardSlots(persona, activity, shot, vaultItems),
    [persona, activity, shot, vaultItems],
  );

  const compiled = useMemo(
    () =>
      compileShotPrompt(activeTarget, {
        personaName: persona.name,
        identity: persona.identity,
        shot,
        resolvedVaultItems,
        aspectRatio: activity.aspectRatio,
        includeRefTags,
      }),
    [
      activeTarget,
      persona.name,
      persona.identity,
      shot,
      resolvedVaultItems,
      activity.aspectRatio,
      includeRefTags,
    ],
  );

  const overrideValue = shot.promptOverrides[activeTarget];
  const isOverridden = overrideValue !== undefined;
  const displayedPrompt = isOverridden ? overrideValue : compiled.prompt;
  const highlightedPrompt = useMemo(
    () => (isOverridden ? null : renderHighlightedPrompt(displayedPrompt)),
    [isOverridden, displayedPrompt],
  );
  const meta = COMPILER_METADATA[activeTarget];

  const handleCopy = async (text: string, key: 'main' | 'negative') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      addToast(
        key === 'main'
          ? t.compiler.copiedMainToast(meta.label)
          : t.compiler.copiedNegativeToast(meta.label),
        'success',
      );
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
        copiedTimerRef.current = null;
      }, 1800);
    } catch {
      addToast(t.compiler.clipboardDenied, 'error');
    }
  };

  const handleClickRefChip = async (slotTag: string) => {
    if (isOverridden) {
      const next = displayedPrompt.trimEnd()
        ? `${displayedPrompt.trimEnd()} ${slotTag}`
        : slotTag;
      await setShotPromptOverride(activity.id, shot.id, activeTarget, next);
      return;
    }
    try {
      await navigator.clipboard.writeText(slotTag);
      addToast(t.referenceBoard.copiedSlotToast(slotTag), 'success');
    } catch {
      addToast(t.compiler.clipboardDenied, 'error');
    }
  };

  return (
    <section className="flex flex-col bg-zinc-950/60">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
          <h3 className="text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
            {t.compiler.heading}
          </h3>
          {isOverridden && <Badge variant="amber">{t.compiler.customOverride}</Badge>}
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {!manual && <Button
            variant="outline"
            size="xs"
            loading={isRenderingShot}
            onClick={async () => {
              setIsRenderingShot(true);
              try {
                await enqueueShotRender(activity.id, shot.id, activeCompilerMode);
              } finally {
                setIsRenderingShot(false);
              }
            }}
            leftIcon={<Zap className="h-3 w-3" />}
            className="border-emerald-500/40 bg-emerald-500/15 px-2.5 text-emerald-200 hover:bg-emerald-500/25"
          >
            {t.automation.inline.autoRenderShotButton}
          </Button>}

          <Button
            variant="primary"
            size="xs"
            onClick={() => void handleCopy(displayedPrompt, 'main')}
            leftIcon={
              copiedKey === 'main' ? (
                <Check className="h-3 w-3 text-zinc-950" />
              ) : (
                <Copy className="h-3 w-3" />
              )
            }
            className="px-2.5"
          >
            {copiedKey === 'main' ? t.compiler.copied : t.compiler.copyPrompt}
          </Button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        {manual && <p className="rounded-lg border border-cyan-500/25 p-3 text-xs leading-relaxed text-zinc-300">
          {activeCompilerMode === 'image' ? t.automation.inline.manualImage : t.automation.inline.manualVideo}
        </p>}
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { mode: 'image', icon: ImageIcon, target: persona.defaultImageCompiler },
              { mode: 'video', icon: Film, target: persona.defaultVideoCompiler },
            ] as const
          ).map(({ mode, icon: Icon, target }) => {
            const active = activeCompilerMode === mode;
            const hasOverride = shot.promptOverrides[target] !== undefined;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveCompilerMode(mode)}
                className={`flex min-w-0 flex-col items-start gap-1 rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                  active
                    ? 'border-cyan-500/60 bg-cyan-500/15 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Icon className="h-3.5 w-3.5 text-cyan-400" />
                  {t.compiler.modeLabels[mode]}
                </span>
                <span className="font-mono-code text-[10px] text-zinc-400">
                  {COMPILER_METADATA[target].shortLabel}
                  {hasOverride ? ' *' : ''}
                </span>
              </button>
            );
          })}
        </div>

        {refSlots.length > 0 && (
          <div className="rounded-md border border-zinc-800/80 bg-zinc-900/50 px-2.5 py-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                {t.compiler.refSlotsBarLabel}
              </span>
              <span className="text-[10px] text-zinc-500">
                {isOverridden ? t.compiler.clickRefToInsertHint : t.compiler.clickRefToCopyHint}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {refSlots.map(({ slot, item }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleClickRefChip(slot)}
                  title={`${slot} · ${item.name}`}
                  className="inline-flex items-center gap-1 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-200 ring-1 ring-cyan-500/30 transition-colors hover:bg-cyan-400/25"
                >
                  <span className="font-mono-code font-bold text-cyan-300">{slot}</span>
                  <span className="max-w-[96px] truncate text-zinc-300">{item.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span className="truncate">{t.compiler.taglines[activeTarget]}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            {!isOverridden && (
              <Button
                variant={includeRefTags ? 'accent-subtle' : 'outline'}
                size="xs"
                onClick={() => setIncludeRefTags((prev) => !prev)}
                leftIcon={<Tag className="h-2.5 w-2.5" />}
                className="h-6 px-2 text-[10px]"
              >
                {t.compiler.includeRefTagsLabel}
              </Button>
            )}
            {isOverridden ? (
              <Button
                variant="secondary"
                size="xs"
                onClick={() => void clearShotPromptOverride(activity.id, shot.id, activeTarget)}
                leftIcon={<RotateCcw className="h-2.5 w-2.5" />}
                className="h-6 px-2 text-[10px]"
              >
                {t.compiler.resetToAuto}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="xs"
                onClick={() =>
                  void setShotPromptOverride(activity.id, shot.id, activeTarget, compiled.prompt)
                }
                leftIcon={<Pencil className="h-2.5 w-2.5" />}
                className="h-6 bg-zinc-900 px-2 text-[10px] text-zinc-400"
              >
                {t.compiler.override}
              </Button>
            )}
          </div>
        </div>

        {isOverridden ? (
          <Textarea
            rows={8}
            mono
            resize="y"
            value={displayedPrompt}
            onChange={(e) =>
              void setShotPromptOverride(activity.id, shot.id, activeTarget, e.target.value)
            }
            className="border-amber-500/40 bg-zinc-900/90 p-3 text-[11px] focus:border-amber-400"
          />
        ) : (
          <pre className="max-h-64 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-900/70 p-3 font-mono-code text-[11px] leading-relaxed whitespace-pre-wrap text-zinc-200">
            {highlightedPrompt}
          </pre>
        )}

        {compiled.negativePrompt && (
          <div className="rounded-md border border-zinc-800/80 bg-zinc-900/50 p-2.5">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                {t.compiler.negativePrompt}
              </span>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => void handleCopy(compiled.negativePrompt ?? '', 'negative')}
                leftIcon={
                  copiedKey === 'negative' ? (
                    <Check className="h-2.5 w-2.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-2.5 w-2.5" />
                  )
                }
                className="h-5 px-1.5 text-[10px]"
              >
                {copiedKey === 'negative' ? t.common.copied : t.common.copy}
              </Button>
            </div>
            <p className="font-mono-code text-[10px] leading-relaxed text-zinc-400">
              {compiled.negativePrompt}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-zinc-800/70 pt-2.5">
          <ul className="min-w-0 flex-1 space-y-0.5 text-[10px] text-zinc-500">
            {compiled.hints.map((hint) => (
              <li key={hint} className="truncate">
                • {hint}
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-1.5">
            {onQuickSaveTake && (
              <Button
                variant="accent-subtle"
                size="xs"
                onClick={() =>
                  onQuickSaveTake({
                    mode: activeCompilerMode,
                    target: activeTarget,
                    promptText: displayedPrompt,
                    negativePrompt: compiled.negativePrompt,
                  })
                }
                leftIcon={<Zap className="h-3 w-3" />}
                className="px-2.5"
              >
                {t.take.quickSaveButton}
              </Button>
            )}
            <Button
              variant="outline"
              size="xs"
              onClick={() =>
                onTriggerSaveTake({
                  mode: activeCompilerMode,
                  target: activeTarget,
                  promptText: displayedPrompt,
                  negativePrompt: compiled.negativePrompt,
                })
              }
              className="border-emerald-500/40 bg-emerald-500/15 px-2.5 text-emerald-300 hover:bg-emerald-500/25"
            >
              {t.take.addTakeButton}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
});
