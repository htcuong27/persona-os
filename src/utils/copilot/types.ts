import type {
  Activity,
  ContinuityEntry,
  CopilotActivitySuggestion,
  Language,
  Persona,
  StoryArc,
  VaultItem,
} from '../../types/models';

export interface CopilotContextInput {
  persona: Persona;
  vaultItems: VaultItem[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  activities: Activity[];
  selectedDate: string;
  ideasOnly?: boolean;
  language: Language;
}

export interface CopilotGenerateResult {
  summary: string;
  suggestions: CopilotActivitySuggestion[];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function collectRecentContinuityNotes(
  activities: Activity[],
  continuityEntries: ContinuityEntry[],
): string[] {
  const notes: string[] = [];
  const sortedEntries = [...continuityEntries].sort((a, b) => b.date.localeCompare(a.date));
  for (const entry of sortedEntries.slice(0, 4)) {
    notes.push(`[${entry.date}] ${entry.title}: ${entry.content}`);
  }
  const sortedActs = [...activities]
    .filter((a) => a.continuityNote.trim().length > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const act of sortedActs.slice(0, 4)) {
    notes.push(`[${act.date} ${act.timeSlot}] ${act.title}: ${act.continuityNote}`);
  }
  return notes.slice(0, 6);
}
