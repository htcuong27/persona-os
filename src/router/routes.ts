import { isPlannerViewMode } from '../store/helpers';
import type {
  AutomationSubTab,
  SettingsSection,
  StudioSurfaceMode,
  VaultSubTab,
} from '../store/types';
import type { Activity, PlannerViewMode, WorkspaceTab } from '../types/models';

export type AppRoute =
  | { kind: 'root' }
  | { kind: 'onboarding' }
  | { kind: 'vault'; subTab: VaultSubTab }
  | { kind: 'planner'; activityId?: string; viewMode?: PlannerViewMode; date?: string }
  | { kind: 'studio'; activityId?: string; shotId?: string; surface: StudioSurfaceMode }
  | { kind: 'publishing'; activityId?: string }
  | { kind: 'automation'; subTab: AutomationSubTab }
  | { kind: 'team' }
  | { kind: 'copilot' }
  | { kind: 'not-found'; pathname: string };

export function resolveActivityTarget(
  route: AppRoute,
  activities: Activity[],
  personaId: string | undefined,
  activeId: string | null,
) {
  const id = 'activityId' in route ? route.activityId : undefined;
  const shotId = route.kind === 'studio' ? route.shotId : undefined;
  const target = id || shotId
    ? activities.find((a) => a.id === (id ?? activeId) && a.personaId === personaId)
    : undefined;
  const invalid = Boolean((id && !target) || (shotId && !target?.shots.some((shot) => shot.id === shotId)));
  return { id, target, invalid };
}

export interface ParsedLocation {
  route: AppRoute;
  settingsSection?: SettingsSection;
  authError?: string;
}

export interface WorkspaceRouteState {
  activeTab: WorkspaceTab;
  vaultSubTab: VaultSubTab;
  plannerViewMode: PlannerViewMode;
  selectedDate: string;
  focusActivityId?: string | null;
  activeActivityId: string | null;
  selectedShotId: string | null;
  studioSurface: StudioSurfaceMode;
  automationSubTab: AutomationSubTab;
  settingsModalOpen: boolean;
  settingsModalSection: SettingsSection;
  teamModeEnabled: boolean;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isAutomationSubTab(value: string): value is AutomationSubTab {
  return (
    value === 'control' ||
    value === 'approvals' ||
    value === 'queue'
  );
}

export function isSettingsSection(value: string): value is SettingsSection {
  return (
    value === 'general' ||
    value === 'persona' ||
    value === 'ai-keys' ||
    value === 'webhooks' ||
    value === 'data'
  );
}

function safeDecodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function normalizePathname(rawPathname: string): string {
  const trimmed = rawPathname.trim();
  if (!trimmed || trimmed === '/') return '/';
  const collapsed = trimmed.replace(/\/+/g, '/');
  const withLeadingSlash = collapsed.startsWith('/') ? collapsed : `/${collapsed}`;
  return withLeadingSlash.length > 1 && withLeadingSlash.endsWith('/')
    ? withLeadingSlash.slice(0, -1)
    : withLeadingSlash;
}

export function parseLocation(rawPathname: string, rawSearch = ''): ParsedLocation {
  const pathname = normalizePathname(rawPathname);
  const params = new URLSearchParams(rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch);

  const rawSettings = params.get('settings');
  const settingsSection =
    rawSettings && isSettingsSection(rawSettings) ? rawSettings : undefined;
  const activityId = params.get('activity')?.trim();
  const focus = activityId ? { activityId } : {};
  const rawAuthError = params.get('auth_error')?.trim();
  const authError = rawAuthError ? rawAuthError : undefined;

  if (pathname === '/') {
    return { route: { kind: 'root' }, settingsSection, authError };
  }

  const segments = pathname
    .slice(1)
    .split('/')
    .map(safeDecodeSegment);

  const [first, second, third, ...rest] = segments;

  if (rest.length > 0) {
    return { route: { kind: 'not-found', pathname }, settingsSection, authError };
  }

  if (first === 'onboarding' && !second) {
    return { route: { kind: 'onboarding' }, settingsSection, authError };
  }

  if (first === 'memory' && !second) {
    return { route: { kind: 'vault', subTab: 'memory' }, settingsSection, authError };
  }

  if (first === 'vault') {
    if (!second || second === 'assets') {
      return { route: { kind: 'vault', subTab: 'assets' }, settingsSection, authError };
    }
    if (second === 'memory' && !third) {
      return { route: { kind: 'vault', subTab: 'memory' }, settingsSection, authError };
    }
    return { route: { kind: 'not-found', pathname }, settingsSection, authError };
  }

  if (first === 'planner') {
    const rawDate = params.get('date')?.trim();
    const date = rawDate && DATE_RE.test(rawDate) && Number.isFinite(Date.parse(rawDate)) && new Date(rawDate).toISOString().startsWith(rawDate) ? rawDate : undefined;

    if (!second) {
      return { route: { kind: 'planner', ...focus, date }, settingsSection, authError };
    }
    if (isPlannerViewMode(second) && !third) {
      return { route: { kind: 'planner', ...focus, viewMode: second, date }, settingsSection, authError };
    }
    return { route: { kind: 'not-found', pathname }, settingsSection, authError };
  }

  if (first === 'studio') {
    const rawShot = params.get('shot')?.trim();
    const shotId = rawShot ? rawShot : undefined;

    if (!second) {
      return { route: { kind: 'studio', surface: 'storyboard', shotId }, settingsSection, authError };
    }
    if (second === 'board' && !third) {
      return { route: { kind: 'studio', surface: 'board', shotId }, settingsSection, authError };
    }
    if (!third) {
      return {
        route: { kind: 'studio', activityId: second, surface: 'storyboard', shotId },
        settingsSection,
        authError,
      };
    }
    if (third === 'board') {
      return {
        route: { kind: 'studio', activityId: second, surface: 'board', shotId },
        settingsSection,
        authError,
      };
    }
    return { route: { kind: 'not-found', pathname }, settingsSection, authError };
  }

  if (first === 'publishing' && !second) {
    return { route: { kind: 'publishing', ...focus }, settingsSection, authError };
  }

  if (first === 'automation') {
    if (!second || (second === 'webhooks' && !third)) {
      return { route: { kind: 'automation', subTab: 'control' }, settingsSection, authError };
    }
    if (isAutomationSubTab(second) && !third) {
      return { route: { kind: 'automation', subTab: second }, settingsSection, authError };
    }
    return { route: { kind: 'not-found', pathname }, settingsSection, authError };
  }

  if (first === 'team' && !second) {
    return { route: { kind: 'team' }, settingsSection, authError };
  }

  if (first === 'copilot' && !second) {
    return { route: { kind: 'copilot' }, settingsSection, authError };
  }

  return { route: { kind: 'not-found', pathname }, settingsSection, authError };
}

export interface BuildPathOptions {
  settingsSection?: SettingsSection;
  today?: string;
}

export function buildPath(route: AppRoute, options: BuildPathOptions = {}): string {
  const params = new URLSearchParams();
  if ((route.kind === 'planner' || route.kind === 'publishing') && route.activityId) {
    params.set('activity', route.activityId);
  }
  let pathname = '/';

  switch (route.kind) {
    case 'root':
      pathname = '/';
      break;
    case 'onboarding':
      pathname = '/onboarding';
      break;
    case 'vault':
      pathname = route.subTab === 'memory' ? '/vault/memory' : '/vault';
      break;
    case 'planner':
      pathname =
        route.viewMode && route.viewMode !== 'day' ? `/planner/${route.viewMode}` : '/planner';
      if (route.date && DATE_RE.test(route.date) && route.date !== options.today) {
        params.set('date', route.date);
      }
      break;
    case 'studio':
      if (route.activityId) {
        const encoded = encodeURIComponent(route.activityId);
        pathname = route.surface === 'board' ? `/studio/${encoded}/board` : `/studio/${encoded}`;
      } else {
        pathname = route.surface === 'board' ? '/studio/board' : '/studio';
      }
      if (route.shotId) {
        params.set('shot', route.shotId);
      }
      break;
    case 'publishing':
      pathname = '/publishing';
      break;
    case 'automation':
      pathname = route.subTab === 'control' ? '/automation' : `/automation/${route.subTab}`;
      break;
    case 'team':
      pathname = '/team';
      break;
    case 'copilot':
      pathname = '/copilot';
      break;
    case 'not-found':
      pathname = normalizePathname(route.pathname);
      break;
  }

  if (options.settingsSection) {
    params.set('settings', options.settingsSection);
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function buildWorkspacePathFromState(
  state: WorkspaceRouteState,
  today?: string,
): string {
  const settingsSection = state.settingsModalOpen ? state.settingsModalSection : undefined;

  switch (state.activeTab) {
    case 'vault':
      return buildPath({ kind: 'vault', subTab: state.vaultSubTab }, { settingsSection });
    case 'memory':
      return buildPath({ kind: 'vault', subTab: 'memory' }, { settingsSection });
    case 'planner':
      return buildPath(
        {
          kind: 'planner',
          viewMode: state.plannerViewMode,
          activityId: state.focusActivityId ?? undefined,
          date: state.selectedDate,
        },
        { settingsSection, today },
      );
    case 'studio':
      return buildPath(
        {
          kind: 'studio',
          activityId: state.activeActivityId ?? undefined,
          shotId: state.selectedShotId ?? undefined,
          surface: state.studioSurface,
        },
        { settingsSection },
      );
    case 'publishing':
      return buildPath({ kind: 'publishing', activityId: state.focusActivityId ?? undefined }, { settingsSection });
    case 'automation':
      return buildPath({ kind: 'automation', subTab: state.automationSubTab }, { settingsSection });
    case 'team':
      if (!state.teamModeEnabled) {
        return buildPath(
          { kind: 'planner', viewMode: state.plannerViewMode, date: state.selectedDate },
          { settingsSection, today },
        );
      }
      return buildPath({ kind: 'team' }, { settingsSection });
    case 'copilot':
      return buildPath({ kind: 'copilot' }, { settingsSection });
  }
}

export function getTabDefaultPath(tab: WorkspaceTab): string {
  switch (tab) {
    case 'vault':
      return '/vault';
    case 'memory':
      return '/vault/memory';
    case 'planner':
      return '/planner';
    case 'studio':
      return '/studio';
    case 'publishing':
      return '/publishing';
    case 'automation':
      return '/automation';
    case 'team':
      return '/team';
    case 'copilot':
      return '/copilot';
  }
}
