import { CalendarClock, Compass, UserCheck } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { RouteLink, navigateTo } from '../../router';
import { usePersonaStore } from '../../store/usePersonaStore';
import { Badge } from '../ui';

interface NotFoundViewProps {
  pathname: string;
}

export function NotFoundView({ pathname }: NotFoundViewProps) {
  const setActiveTab = usePersonaStore((s) => s.setActiveTab);
  const { t } = useTranslation();

  const handleGoPlanner = () => {
    navigateTo('/planner');
    void setActiveTab('planner');
  };

  const handleGoVault = () => {
    navigateTo('/vault');
    void setActiveTab('vault');
  };

  return (
    <main className="flex min-w-0 flex-1 items-center justify-center bg-zinc-950 p-6">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800/90 bg-zinc-900/70 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>

        <Badge variant="cyan" mono className="mb-3">
          {t.notFound.code}
        </Badge>

        <h1 className="text-lg font-semibold tracking-tight text-zinc-100">{t.notFound.title}</h1>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          {t.notFound.description(pathname)}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <RouteLink
            to="/planner"
            onNavigate={handleGoPlanner}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-xs font-medium text-zinc-950 transition-colors hover:bg-cyan-400"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            <span>{t.notFound.backToPlanner}</span>
          </RouteLink>
          <RouteLink
            to="/vault"
            onNavigate={handleGoVault}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-800"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>{t.notFound.openVault}</span>
          </RouteLink>
        </div>
      </div>
    </main>
  );
}
