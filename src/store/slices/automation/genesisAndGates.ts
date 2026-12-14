import { copilotErrorMessage } from '../../../utils/copilot/errorMessage';
import { DEFAULT_IMAGE_COMPILER, DEFAULT_VIDEO_COMPILER } from '../../../constants/persona';
import { db } from '../../../db/database';
import { getTranslations } from '../../../i18n/translations';
import type {
  ApprovalGateItem,
  ApprovalGateKind,
  Persona,
  RoutineTemplate,
  StoryArc,
  VaultItem,
  VaultItemType,
  VisionDescribeResult,
} from '../../../types/models';
import {
  createDefaultAutomationConfig,
  createDefaultAutomationRules,
  createDefaultWebhookBridge,
  getTodayDateKey,
} from '../../../utils/automation/defaults';
import { generatePersonaGenesisBlueprint } from '../../../utils/automation/genesisService';
import { analyzeVaultImageWithVision } from '../../../utils/automation/visionService';
import { createId } from '../../../utils/id';
import { META_ACTIVE_PERSONA, META_ACTIVE_TAB } from '../../helpers';
import { abortActiveAutomation, type AutomationHelpers } from './runtime';

export async function runPersonaGenesis(
  ctx: AutomationHelpers,
  conceptPrompt: string,
  autoRunInitialCycle = true,
): Promise<boolean> {
  const { set, get, appendLog } = ctx;
  if (!conceptPrompt.trim()) return false;
  abortActiveAutomation();
  set({ isGenesisGenerating: true });
  try {
    const { blueprint, usedFallback, fallbackReason } = await generatePersonaGenesisBlueprint(
      conceptPrompt,
      get().copilotSettings,
    );
    const now = Date.now();
    const personaId = createId('persona');

    const vaultItems: VaultItem[] = blueprint.starterVaultItems.map((item, idx) => ({
      id: createId('vault'),
      personaId,
      type: item.type,
      name: item.name,
      promptDescription: item.promptDescription,
      notes: item.notes,
      sheetTag: item.sheetTag,
      version: 1,
      createdAt: now + idx,
      updatedAt: now + idx,
    }));

    const defaultSheetIds = vaultItems
      .filter((v) => v.type === 'character-sheet')
      .map((v) => v.id);

    const persona: Persona = {
      id: personaId,
      name: blueprint.name,
      niche: blueprint.niche,
      bio: blueprint.bio,
      identity: { ...blueprint.identity },
      defaultCharacterSheetIds: defaultSheetIds,
      defaultImageCompiler: blueprint.defaultImageCompiler ?? DEFAULT_IMAGE_COMPILER,
      defaultVideoCompiler: blueprint.defaultVideoCompiler ?? DEFAULT_VIDEO_COMPILER,
      createdAt: now,
      updatedAt: now,
    };

    const storyArc: StoryArc = {
      id: createId('arc'),
      personaId,
      title: blueprint.starterStoryArc.title,
      description: blueprint.starterStoryArc.description,
      status: 'active',
      color: blueprint.starterStoryArc.color,
      startDate: getTodayDateKey(),
      createdAt: now,
      updatedAt: now,
    };

    const attachedStarterIds = vaultItems
      .filter((v) => v.type !== 'character-sheet')
      .slice(0, 3)
      .map((v) => v.id);

    const routines: RoutineTemplate[] = blueprint.starterRoutines.map((r, idx) => ({
      id: createId('routine'),
      personaId,
      title: r.title,
      summary: r.summary,
      timeSlot: r.timeSlot,
      weekdays: [...r.weekdays],
      aspectRatio: r.aspectRatio,
      storyArcId: storyArc.id,
      attachedVaultItemIds: attachedStarterIds,
      isActive: true,
      createdAt: now + idx,
      updatedAt: now + idx,
    }));

    const automationConfig = createDefaultAutomationConfig(personaId);
    const automationRules = createDefaultAutomationRules(personaId);
    const webhookBridge = createDefaultWebhookBridge(personaId);

    await Promise.all([
      db.personas.put(persona),
      db.vaultItems.bulkPut(vaultItems),
      db.storyArcs.put(storyArc),
      db.routineTemplates.bulkPut(routines),
      db.automationConfigs.put(automationConfig),
      db.automationRules.bulkPut(automationRules),
      db.webhookBridges.put(webhookBridge),
      db.meta.put({ key: META_ACTIVE_PERSONA, value: personaId }),
      db.meta.put({ key: META_ACTIVE_TAB, value: 'automation' }),
    ]);

    set((state) => ({
      personas: [persona, ...state.personas],
      activePersonaId: personaId,
      vaultItems,
      activities: [],
      storyArcs: [storyArc],
      continuityEntries: [],
      routineTemplates: routines,
      copilotRuns: [],
      automationConfig,
      automationJobs: [],
      approvalGates: [],
      automationRules,
      webhookBridge,
      automationLogs: [],
      focusActivityId: null,
      focusOutput: false,
      activeActivityId: null,
      selectedShotId: null,
      activeTab: 'automation',
      isGenesisGenerating: false,
    }));

    const tr = getTranslations(get().language).automation;
    await appendLog(
      personaId,
      'persona-genesis',
      fallbackReason ? 'warning' : 'success',
      `1-Prompt Persona Genesis: ${persona.name}`,
      fallbackReason
        ? `Created Identity DNA, ${vaultItems.length} Vault assets, 1 Story Arc, and ${routines.length} Weekly Routines (Local Architect fallback — AI error: ${fallbackReason}).`
        : `Created Identity DNA, ${vaultItems.length} Vault assets, 1 Story Arc, and ${routines.length} Weekly Routines (${usedFallback ? 'Local Architect' : 'AI LLM'}).`,
    );
    if (fallbackReason) {
      get().addToast(
        tr.toasts.genesisCreatedWithFallback(persona.name, fallbackReason),
        'info',
        {
          label: tr.actions.openAiKeys,
          onClick: () => get().openSettingsModal('ai-keys'),
        },
      );
    } else {
      get().addToast(
        tr.toasts.genesisCreated(persona.name),
        'success',
      );
    }

    if (autoRunInitialCycle) {
      void get().runAutopilotCycleNow({ silent: true });
    }
    return true;
  } catch (err) {
    set({ isGenesisGenerating: false });
    get().addToast(
      err instanceof Error
        ? err.message
        : getTranslations(get().language).automation.toasts.genesisFailed,
      'error',
    );
    return false;
  }
}

export async function runAutoDescribeVaultImage(
  ctx: AutomationHelpers,
  file: File,
  hintType?: VaultItemType,
): Promise<VisionDescribeResult> {
  const { get, appendLog } = ctx;
  const persona = get().personas.find((p) => p.id === get().activePersonaId);
  const result = await analyzeVaultImageWithVision(
    file,
    persona,
    get().copilotSettings,
    hintType,
  );
  if (result.errorMessage) {
    result.errorMessage = copilotErrorMessage(result.errorMessage, getTranslations(get().language).v3.copilot);
    if (persona) {
      await appendLog(
        persona.id,
        'vision-describe-vault',
        'error',
        `AI Vision Failed: ${file.name}`,
        result.errorMessage,
      );
    }
    const tr = getTranslations(get().language).automation;
    get().addToast(tr.toasts.visionFailed(result.errorMessage), 'error', {
      label: tr.actions.openAiKeys,
      onClick: () => get().openSettingsModal('ai-keys'),
    });
    return result;
  }
  if (persona) {
    await appendLog(
      persona.id,
      'vision-describe-vault',
      'success',
      `AI Vision Analyzed: ${result.name}`,
      result.usedFallback
        ? 'Generated structured English prompt via local offline mode.'
        : 'Extracted visual promptDescription via live AI Vision API.',
    );
  }
  return result;
}

export async function resolveApprovalGate(
  ctx: AutomationHelpers,
  gateId: string,
  decision: 'approved' | 'rejected',
): Promise<void> {
  const { set, get, appendLog } = ctx;
  const gate = get().approvalGates.find((g) => g.id === gateId);
  if (!gate || gate.status !== 'pending') return;
  const updated: ApprovalGateItem = {
    ...gate,
    status: decision,
    resolvedAt: Date.now(),
  };
  await db.approvalGates.put(updated);
  if (get().activePersonaId === gate.personaId) {
    set((state) => ({
      approvalGates: state.approvalGates.map((g) => (g.id === gateId ? updated : g)),
    }));
  }
  if (decision === 'approved') {
    await appendLog(
      gate.personaId,
      'system',
      'success',
      `Approved Gate: ${gate.title}`,
      'Resuming autonomous pipeline for this episode.',
    );
    void get().runAutopilotCycleNow({ silent: true });
  } else {
    await appendLog(
      gate.personaId,
      'system',
      'warning',
      `Rejected Gate: ${gate.title}`,
      'Skipped automatic progression for this episode.',
    );
  }
}

export async function approveAllGates(
  ctx: AutomationHelpers,
  kind?: ApprovalGateKind,
): Promise<void> {
  const { set, get } = ctx;
  const targets = get().approvalGates.filter(
    (g) => g.status === 'pending' && (kind ? g.gateKind === kind : true),
  );
  if (targets.length === 0) return;
  const now = Date.now();
  const approved = targets.map((g) => ({
    ...g,
    status: 'approved' as const,
    resolvedAt: now,
  }));
  await db.approvalGates.bulkPut(approved);
  const map = new Map(approved.map((g) => [g.id, g]));
  set((state) => ({
    approvalGates: state.approvalGates.map((g) => map.get(g.id) ?? g),
  }));
  get().addToast(
    getTranslations(get().language).automation.toasts.approvedGates(approved.length),
    'success',
  );
  void get().runAutopilotCycleNow({ silent: true });
}
