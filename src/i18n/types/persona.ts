import type {
  CharacterSheetTag,
  VaultItemType,
} from '../../types/models';

export interface PersonaTranslations {
  persona: {
    profileHeading: string;
    identityHeading: string;
    identitySubtitle: string;
    avatarLabel: string;
    nameLabel: string;
    nicheLabel: string;
    bioLabel: string;
    ageRange: string;
    faceAndHair: string;
    bodyAndBuild: string;
    voiceAndPacing: string;
    personality: string;
    catchphrases: string;
    filmingStyle: string;
    placeholders: {
      ageRange: string;
      faceAndHair: string;
      bodyAndBuild: string;
      voiceAndPacing: string;
      personality: string;
      catchphrases: string;
      filmingStyle: string;
    };
    defaultSheetSummary: (count: number) => string;
    expandDnaButton: string;
    collapseDnaButton: string;
    dnaSummaryEmpty: string;
    aiFillFromAvatarButton: string;
    aiFillFromAvatarLoading: string;
    aiFillFromAvatarSuccess: string;
    filmingStylePresetsLabel: string;
    filmingStylePresets: string[];
  };
  vault: {
    heading: (count: number) => string;
    addItem: string;
    typeLabels: Record<VaultItemType, string>;
    typeShortLabels: Record<VaultItemType, string>;
    sheetTagLabels: Record<CharacterSheetTag, string>;
    defaultSheetBadge: string;
    setAsDefaultSheet: string;
    unsetDefaultSheet: string;
    versionBadge: (version: number) => string;
    emptyTitle: string;
    emptyDescription: string;
    modalNewTitle: string;
    modalEditTitle: string;
    typeLabel: string;
    sheetTagLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    promptDescLabel: string;
    promptDescPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    imageLabel: string;
    versionNoteHint: string;
    deleteTitle: string;
    deleteDescription: (name: string) => string;
    validationRequired: string;
    saveFailed: string;
    bulkDropTitle: string;
    bulkDropHint: string;
    bulkProgress: (done: number, total: number) => string;
    bulkDoneToast: (count: number) => string;
  };
}
