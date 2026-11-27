import { COMPILER_TARGETS } from '../../constants/cinematography';
import { useTranslation } from '../../hooks/useTranslation';
import type { CompilerTarget } from '../../types/models';

interface CompilerModelTabsProps {
  activeCompiler: CompilerTarget;
  promptOverrides: Partial<Record<CompilerTarget, string>>;
  onSelectCompiler: (target: CompilerTarget) => void;
}

export function CompilerModelTabs({
  activeCompiler,
  promptOverrides,
  onSelectCompiler,
}: CompilerModelTabsProps) {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-4 gap-1 rounded-md border border-zinc-800 bg-zinc-900/80 p-0.5">
      {COMPILER_TARGETS.map((item) => {
        const active = activeCompiler === item.value;
        const hasModelOverride = promptOverrides[item.value] !== undefined;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onSelectCompiler(item.value)}
            className={`relative rounded px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
              active
                ? 'bg-indigo-600/20 text-indigo-200 ring-1 ring-indigo-500/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="block truncate">{item.shortLabel}</span>
            {hasModelOverride && (
              <span
                className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-400"
                title={t.compiler.overrideActiveTitle}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
