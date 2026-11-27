import { useMemo, useState } from 'react';
import { Check, Copy, Pencil, RotateCcw, Sparkles } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useShotCraftStore } from '../../store/useShotCraftStore';
import type { AspectRatio, Asset, Shot } from '../../types/models';
import { COMPILER_METADATA, compileShotPrompt } from '../../utils/compilers';
import { CompilerModelTabs } from './CompilerModelTabs';

interface PromptCompilerPanelProps {
  shot: Shot;
  assets: Asset[];
  aspectRatio: AspectRatio;
}

export function PromptCompilerPanel({ shot, assets, aspectRatio }: PromptCompilerPanelProps) {
  const activeCompiler = useShotCraftStore((s) => s.activeCompiler);
  const setActiveCompiler = useShotCraftStore((s) => s.setActiveCompiler);
  const setShotPromptOverride = useShotCraftStore((s) => s.setShotPromptOverride);
  const clearShotPromptOverride = useShotCraftStore((s) => s.clearShotPromptOverride);
  const addToast = useShotCraftStore((s) => s.addToast);
  const { t } = useTranslation();

  const [copiedKey, setCopiedKey] = useState<'main' | 'negative' | null>(null);

  const linkedAssets = useMemo(() => {
    const idSet = new Set(shot.assetIds);
    return assets.filter((a) => idSet.has(a.id));
  }, [assets, shot.assetIds]);

  const compiled = useMemo(
    () => compileShotPrompt(activeCompiler, { shot, linkedAssets, aspectRatio }),
    [activeCompiler, shot, linkedAssets, aspectRatio],
  );

  const overrideValue = shot.promptOverrides[activeCompiler];
  const isOverridden = overrideValue !== undefined;
  const displayedPrompt = isOverridden ? overrideValue : compiled.prompt;
  const meta = COMPILER_METADATA[activeCompiler];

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
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      addToast(t.compiler.clipboardDenied, 'error');
    }
  };

  const handleEnableOverride = () => {
    if (!isOverridden) {
      void setShotPromptOverride(shot.id, activeCompiler, compiled.prompt);
    }
  };

  return (
    <section className="flex flex-col border-t border-zinc-800/90 bg-zinc-950/90">
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          <h3 className="text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
            {t.compiler.heading}
          </h3>
          {isOverridden && (
            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 ring-1 ring-amber-500/30">
              {t.compiler.customOverride}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleCopy(displayedPrompt, 'main')}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-indigo-500"
        >
          {copiedKey === 'main' ? (
            <>
              <Check className="h-3 w-3 text-emerald-300" />
              {t.compiler.copied}
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              {t.compiler.copyPrompt}
            </>
          )}
        </button>
      </div>

      <div className="space-y-3 p-4">
        <CompilerModelTabs
          activeCompiler={activeCompiler}
          promptOverrides={shot.promptOverrides}
          onSelectCompiler={(target) => void setActiveCompiler(target)}
        />

        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span className="truncate">{t.compiler.taglines[activeCompiler]}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            {isOverridden ? (
              <button
                type="button"
                onClick={() => void clearShotPromptOverride(shot.id, activeCompiler)}
                className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300 hover:bg-zinc-800"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                {t.compiler.resetToAuto}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEnableOverride}
                className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              >
                <Pencil className="h-2.5 w-2.5" />
                {t.compiler.override}
              </button>
            )}
          </div>
        </div>

        {isOverridden ? (
          <textarea
            rows={7}
            value={displayedPrompt}
            onChange={(e) => void setShotPromptOverride(shot.id, activeCompiler, e.target.value)}
            className="w-full resize-y rounded-md border border-amber-500/40 bg-zinc-900/90 p-3 font-mono-code text-[11px] leading-relaxed text-zinc-100 focus:border-amber-400 focus:outline-none"
          />
        ) : (
          <pre className="max-h-52 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-900/70 p-3 font-mono-code text-[11px] leading-relaxed whitespace-pre-wrap text-zinc-200">
            {displayedPrompt}
          </pre>
        )}

        {compiled.negativePrompt && (
          <div className="rounded-md border border-zinc-800/80 bg-zinc-900/50 p-2.5">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                {t.compiler.negativePrompt}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(compiled.negativePrompt ?? '', 'negative')}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                {copiedKey === 'negative' ? (
                  <>
                    <Check className="h-2.5 w-2.5 text-emerald-400" />
                    {t.common.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-2.5 w-2.5" />
                    {t.common.copy}
                  </>
                )}
              </button>
            </div>
            <p className="font-mono-code text-[10px] leading-relaxed text-zinc-400">
              {compiled.negativePrompt}
            </p>
          </div>
        )}

        {compiled.hints.length > 0 && (
          <ul className="space-y-0.5 border-t border-zinc-800/70 pt-2 text-[10px] text-zinc-500">
            {compiled.hints.map((hint) => (
              <li key={hint}>• {hint}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
