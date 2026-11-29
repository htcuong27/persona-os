import type {
  WorkspaceTab,
} from '../../types/models';

export interface CoreTranslations {
  common: {
    confirm: string;
    cancel: string;
    save: string;
    create: string;
    add: string;
    new: string;
    delete: string;
    edit: string;
    remove: string;
    close: string;
    copy: string;
    copied: string;
    optional: string;
    loadingWorkspace: string;
    today: string;
    all: string;
    none: string;
  };
  nav: Record<WorkspaceTab, { label: string; shortLabel: string; description: string }>;
  multiPersona: {
    switcherLabel: string;
    noNiche: string;
    newPersonaButton: string;
    addSampleButton: string;
    createModalTitle: string;
  };
  topBar: {
    vaultCount: (count: number) => string;
    activityCount: (count: number) => string;
    pendingChannels: (count: number) => string;
    import: string;
    importTitle: string;
    export: string;
    exportTitle: string;
    languageAria: string;
    deletePersonaTitle: string;
    deletePersonaDesc: (name: string) => string;
    deletePersonaConfirm: string;
    exportedToast: (fileName: string) => string;
    exportFailed: string;
    importFailed: string;
  };
  onboarding: {
    badge: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    nicheLabel: string;
    nichePlaceholder: string;
    bioLabel: string;
    bioPlaceholder: string;
    ageRangeLabel: string;
    ageRangePlaceholder: string;
    faceHairLabel: string;
    faceHairPlaceholder: string;
    filmingStyleLabel: string;
    filmingStylePlaceholder: string;
    createButton: string;
    loadSampleButton: string;
    importBackupButton: string;
    validationNameRequired: string;
  };
  imageUploader: {
    defaultLabel: string;
    invalidType: string;
    remove: string;
    replaceImage: string;
    paste: string;
    pasteTitle: string;
    dropHint: string;
    formatHint: string;
    pastedToast: string;
    noImageInClipboard: string;
    pastePermissionDenied: string;
    pasteShortcutHint: string;
    zoomImage: string;
    zoomIn: string;
    zoomOut: string;
    resetZoom: string;
    closeLightbox: string;
    lightboxHint: string;
  };
  toast: {
    dismissAria: string;
    loadFailed: string;
    switchedPersona: (name: string) => string;
    createdPersona: (name: string) => string;
    deletedPersona: (name: string) => string;
    loadedSamplePersona: string;
    importedPersona: (name: string) => string;
    addedVaultItem: (name: string) => string;
    updatedVaultItem: (name: string, version: number) => string;
    deletedVaultItem: (name: string) => string;
    addedStoryArc: (title: string) => string;
    deletedStoryArc: (title: string) => string;
    addedContinuityEntry: string;
    deletedContinuityEntry: string;
    addedRoutineTemplate: (title: string) => string;
    deletedRoutineTemplate: (title: string) => string;
    appliedRoutinesToast: (count: number) => string;
    routinesNoNewActivities: string;
    addedActivity: (title: string) => string;
    deletedActivity: (title: string) => string;
    duplicatedShot: (title: string) => string;
    deletedShot: (title: string) => string;
    resetPrompt: string;
    savedTake: string;
    markedTakeFinal: (label: string) => string;
    deletedTake: string;
  };
}
