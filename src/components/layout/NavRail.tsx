import {
  BookOpen,
  CalendarClock,
  Clapperboard,
  Share2,
  Sparkles,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import type { WorkspaceTab } from '../../types/models';
import { PersonaSwitcher } from './PersonaSwitcher';

const NAV_ITEMS: Array<{
  tab: WorkspaceTab;
  icon: typeof UserCheck;
}> = [
  { tab: 'automation', icon: Zap },
  { tab: 'vault', icon: UserCheck },
  { tab: 'memory', icon: BookOpen },
  { tab: 'planner', icon: CalendarClock },
  { tab: 'studio', icon: Clapperboard },
  { tab: 'publishing', icon: Share2 },
  { tab: 'copilot', icon: Sparkles },
  { tab: 'team', icon: Users },
];

export function NavRail() {
  const activeTab = usePersonaStore((s) => s.activeTab);
  const setActiveTab = usePersonaStore((s) => s.setActiveTab);
  const approvalGates = usePersonaStore((s) => s.approvalGates);
  const { t } = useTranslation();

  const pendingGateCount = approvalGates.filter((g) => g.status === 'pending').length;

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-900/70 p-3">
      <PersonaSwitcher />

      <nav className="space-y-1">
        {NAV_ITEMS.map(({ tab, icon: Icon }) => {
          const isActive = activeTab === tab;
          const meta = t.nav[tab];
          return (
            <button
              key={tab}
              type="button"
              onClick={() => void setActiveTab(tab)}
              className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? 'border-indigo-500/40 bg-indigo-500/12 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:border-zinc-800 hover:bg-zinc-900 hover:text-zinc-200'
              }`}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  isActive ? 'text-indigo-400' : 'text-zinc-500'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="truncate text-xs font-medium">{meta.label}</p>
                  {tab === 'automation' && pendingGateCount > 0 && (
                    <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/40">
                      {pendingGateCount}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-zinc-500">
                  {meta.description}
                </p>
              </div>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
