import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import {
  selectActiveActivity,
  selectActivePersona,
  usePersonaStore,
} from '../store/usePersonaStore';
import { getTodayDateString } from '../utils/format';
import { navigateTo, useRouterLocation } from './history';
import {
  buildWorkspacePathFromState,
  parseLocation,
  type WorkspaceRouteState,
} from './routes';

export interface AppRouterState {
  pathname: string;
  search: string;
  isNotFound: boolean;
  notFoundPathname: string | null;
}

export function useAppRouterSync(): AppRouterState {
  const location = useRouterLocation();
  const { t } = useTranslation();

  const authChecked = usePersonaStore((s) => s.authChecked);
  const authUser = usePersonaStore((s) => s.authUser);
  const isHydrated = usePersonaStore((s) => s.isHydrated);
  const activePersona = usePersonaStore(selectActivePersona);
  const activeActivity = usePersonaStore(selectActiveActivity);

  const activeTab = usePersonaStore((s) => s.activeTab);
  const vaultSubTab = usePersonaStore((s) => s.vaultSubTab);
  const plannerViewMode = usePersonaStore((s) => s.plannerViewMode);
  const selectedDate = usePersonaStore((s) => s.selectedDate);
  const activeActivityId = usePersonaStore((s) => s.activeActivityId);
  const selectedShotId = usePersonaStore((s) => s.selectedShotId);
  const studioSurface = usePersonaStore((s) => s.studioSurface);
  const automationSubTab = usePersonaStore((s) => s.automationSubTab);
  const settingsModalOpen = usePersonaStore((s) => s.settingsModalOpen);
  const settingsModalSection = usePersonaStore((s) => s.settingsModalSection);
  const teamModeEnabled = usePersonaStore((s) => s.teamModeEnabled);

  const isWorkspaceReady = Boolean(authChecked && authUser && isHydrated && activePersona);

  const parsed = useMemo(
    () => parseLocation(location.pathname, location.search),
    [location.pathname, location.search],
  );

  const isNotFound = isWorkspaceReady && parsed.route.kind === 'not-found';
  const notFoundPathname =
    isWorkspaceReady && parsed.route.kind === 'not-found' ? parsed.route.pathname : null;

  const hasAppliedInitialUrlRef = useRef(false);
  const lastHandledUrlRef = useRef<string | null>(null);
  const lastStorePathRef = useRef<string | null>(null);

  // Reset sync refs when user logs out or switches out of workspace
  useEffect(() => {
    if (!isWorkspaceReady) {
      hasAppliedInitialUrlRef.current = false;
      lastHandledUrlRef.current = null;
      lastStorePathRef.current = null;
    }
  }, [isWorkspaceReady]);

  // Auth / onboarding route guards
  useEffect(() => {
    if (!authChecked) return;

    if (!authUser) {
      if (location.pathname === '/onboarding') {
        navigateTo('/', { replace: true });
      }
      return;
    }

    if (isHydrated && !activePersona) {
      if (location.pathname !== '/onboarding') {
        navigateTo('/onboarding', { replace: true });
      }
    }
  }, [authChecked, authUser, isHydrated, activePersona, location.pathname]);

  // URL -> Store sync (initial deep-link + browser Back/Forward + direct navigateTo)
  useEffect(() => {
    if (!isWorkspaceReady) return;

    const currentFullPath = location.fullPath;
    if (hasAppliedInitialUrlRef.current && lastHandledUrlRef.current === currentFullPath) {
      return;
    }

    hasAppliedInitialUrlRef.current = true;
    lastHandledUrlRef.current = currentFullPath;

    const store = usePersonaStore.getState();
    const today = getTodayDateString();
    const currentParsed = parseLocation(location.pathname, location.search);

    if (currentParsed.route.kind === 'not-found') {
      lastStorePathRef.current = buildWorkspacePathFromState(store, today);
      return;
    }

    if (currentParsed.route.kind === 'root' || currentParsed.route.kind === 'onboarding') {
      const canonical = buildWorkspacePathFromState(store, today);
      lastStorePathRef.current = canonical;
      lastHandledUrlRef.current = canonical;
      navigateTo(canonical, { replace: true });
      return;
    }

    const route = currentParsed.route;
    switch (route.kind) {
      case 'vault':
        if (store.activeTab !== 'vault') {
          void store.setActiveTab('vault');
        }
        if (store.vaultSubTab !== route.subTab) {
          store.setVaultSubTab(route.subTab);
        }
        break;
      case 'planner':
        if (store.activeTab !== 'planner') {
          void store.setActiveTab('planner');
        }
        if (route.viewMode && store.plannerViewMode !== route.viewMode) {
          void store.setPlannerViewMode(route.viewMode);
        }
        if (route.date && store.selectedDate !== route.date) {
          void store.setSelectedDate(route.date);
        }
        break;
      case 'studio': {
        if (store.studioSurface !== route.surface) {
          store.setStudioSurface(route.surface);
        }
        const matchedActivity = route.activityId
          ? store.activities.find((a) => a.id === route.activityId)
          : undefined;
        if (matchedActivity) {
          if (store.activeActivityId !== matchedActivity.id || store.activeTab !== 'studio') {
            store.openActivityInStudio(matchedActivity.id);
          }
          if (route.shotId && matchedActivity.shots.some((s) => s.id === route.shotId)) {
            store.selectShot(route.shotId);
          }
        } else {
          if (store.activeTab !== 'studio') {
            void store.setActiveTab('studio');
          }
          const currentAct = store.activities.find((a) => a.id === store.activeActivityId);
          if (route.shotId && currentAct?.shots.some((s) => s.id === route.shotId)) {
            store.selectShot(route.shotId);
          }
        }
        break;
      }
      case 'publishing':
        if (store.activeTab !== 'publishing') {
          void store.setActiveTab('publishing');
        }
        break;
      case 'automation':
        if (store.activeTab !== 'automation') {
          void store.setActiveTab('automation');
        }
        if (store.automationSubTab !== route.subTab) {
          store.setAutomationSubTab(route.subTab);
        }
        break;
      case 'team':
        if (store.teamModeEnabled) {
          if (store.activeTab !== 'team') {
            void store.setActiveTab('team');
          }
        } else if (store.activeTab !== 'planner') {
          void store.setActiveTab('planner');
        }
        break;
      case 'copilot':
        if (!store.copilotDrawerOpen) {
          store.setCopilotDrawerOpen(true);
        }
        break;
    }

    if (currentParsed.settingsSection) {
      if (
        !store.settingsModalOpen ||
        store.settingsModalSection !== currentParsed.settingsSection
      ) {
        store.openSettingsModal(currentParsed.settingsSection);
      }
    } else if (store.settingsModalOpen) {
      store.closeSettingsModal();
    }

    const updatedState = usePersonaStore.getState();
    const canonical = buildWorkspacePathFromState(updatedState, today);
    lastStorePathRef.current = canonical;
    if (canonical !== currentFullPath) {
      lastHandledUrlRef.current = canonical;
      navigateTo(canonical, { replace: true });
    }
  }, [isWorkspaceReady, location.fullPath, location.pathname, location.search]);

  // Store -> URL sync (when Zustand actions mutate navigation state)
  useEffect(() => {
    if (!isWorkspaceReady || !hasAppliedInitialUrlRef.current) return;

    const today = getTodayDateString();
    const routeState: WorkspaceRouteState = {
      activeTab,
      vaultSubTab,
      plannerViewMode,
      selectedDate,
      activeActivityId,
      selectedShotId,
      studioSurface,
      automationSubTab,
      settingsModalOpen,
      settingsModalSection,
      teamModeEnabled,
    };

    const nextPath = buildWorkspacePathFromState(routeState, today);
    if (lastStorePathRef.current === nextPath) {
      return;
    }

    lastStorePathRef.current = nextPath;
    if (nextPath !== location.fullPath) {
      lastHandledUrlRef.current = nextPath;
      navigateTo(nextPath, { replace: false });
    }
  }, [
    isWorkspaceReady,
    activeTab,
    vaultSubTab,
    plannerViewMode,
    selectedDate,
    activeActivityId,
    selectedShotId,
    studioSurface,
    automationSubTab,
    settingsModalOpen,
    settingsModalSection,
    teamModeEnabled,
    location.fullPath,
  ]);

  // Dynamic document.title
  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (!authChecked || !authUser) {
      document.title = 'Persona OS — AI Persona Studio & Content Planner';
      return;
    }

    if (!activePersona) {
      document.title = `${t.onboarding.title} — Persona OS`;
      return;
    }

    if (isNotFound) {
      document.title = `404 — Persona OS`;
      return;
    }

    const tabLabel =
      activeTab === 'vault' && vaultSubTab === 'memory'
        ? t.nav.memory.label
        : t.nav[activeTab].label;

    const contextPart =
      activeTab === 'studio' && activeActivity?.title
        ? `${tabLabel} · ${activeActivity.title}`
        : tabLabel;

    document.title = `${contextPart} · ${activePersona.name} — Persona OS`;
  }, [
    authChecked,
    authUser,
    activePersona,
    isNotFound,
    activeTab,
    vaultSubTab,
    activeActivity?.title,
    t,
  ]);

  return {
    pathname: location.pathname,
    search: location.search,
    isNotFound,
    notFoundPathname,
  };
}
