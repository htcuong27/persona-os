import type { PersonaOSExportPayload } from '../../../types/models';
import { isActivity } from './activity';
import {
  isContinuityEntry,
  isPersona,
  isRoutineTemplate,
  isSerializedMedia,
  isStoryArc,
  isTeamMember,
  isVaultItem,
} from './entities';
import { isRecord, isString } from './primitives';

export { isRecord } from './primitives';

export function isPersonaOSExportPayload(value: unknown): value is PersonaOSExportPayload {
  if (!isRecord(value)) return false;
  return (
    (value.schemaVersion === 1 || value.schemaVersion === 2 || value.schemaVersion === 3) &&
    value.app === 'PersonaOS' &&
    isString(value.exportedAt) &&
    isPersona(value.persona) &&
    Array.isArray(value.vaultItems) &&
    value.vaultItems.every(isVaultItem) &&
    Array.isArray(value.activities) &&
    value.activities.every(isActivity) &&
    (value.storyArcs === undefined ||
      (Array.isArray(value.storyArcs) && value.storyArcs.every(isStoryArc))) &&
    (value.continuityEntries === undefined ||
      (Array.isArray(value.continuityEntries) &&
        value.continuityEntries.every(isContinuityEntry))) &&
    (value.routineTemplates === undefined ||
      (Array.isArray(value.routineTemplates) &&
        value.routineTemplates.every(isRoutineTemplate))) &&
    (value.teamMembers === undefined ||
      (Array.isArray(value.teamMembers) && value.teamMembers.every(isTeamMember))) &&
    Array.isArray(value.media) &&
    value.media.every(isSerializedMedia)
  );
}
