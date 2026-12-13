import type {
  AspectRatio,
  CameraAngle,
  CameraMotion,
  CompilerMode,
  CompilerTarget,
  LightingStyle,
  ShotRole,
} from '../../types/models';

export interface StudioTranslations {
  studio: {
    tools: string;
    storyboardView: string;
    board: string;
    output: string;
    noOutput: string;
    attachOutput: string;
    draft: string;
    preview: string;
    render: string;
    needsOutput: string;
    needsDate: string;
    needsUrl: string;
    refs: string;
    posts: string;
    prevShot: string;
    nextShot: string;
    noActivityTitle: string;
    noActivityDescription: string;
    backToPlanner: string;
    activitySelectorLabel: string;
    defaultHookShotTitle: string;
    shotDefaultTitle: (index: number) => string;
    copySuffix: string;
    addShot: string;
    shotRoles: Record<ShotRole, string>;
    viewGrid: string;
    viewList: string;
    attachedRefsLabel: string;
    continuityLabel: string;
    continuityPlaceholder: string;
    emptyShotsTitle: string;
    emptyShotsDescription: string;
    moveEarlier: string;
    moveLater: string;
    duplicateShot: string;
    deleteShot: string;
    deleteShotTitle: string;
    deleteShotDescription: (title: string) => string;
    noActionYet: string;
    hasSavedTakeBadge: string;
    dragReorderHint: string;
    droppedKeyframeToast: (shotTitle: string) => string;
    droppedTakeToast: (shotTitle: string) => string;
    droppedRefPinnedToast: (itemName: string, shotTitle: string) => string;
  };
  localFolder: {
    chooseFiles: string;
    toolbarButton: string;
    drawerTitle: string;
    drawerSubtitle: string;
    notConnected: string;
    connectButton: string;
    changeButton: string;
    reauthorizeButton: string;
    refreshButton: string;
    disconnectButton: string;
    fileCount: (count: number) => string;
    filters: {
      all: string;
      video: string;
      image: string;
    };
    searchPlaceholder: string;
    emptyListTitle: string;
    emptyListHint: string;
    attachToTakeButton: string;
    useForTake: string;
    dragHint: string;
  };
  inspector: {
    heading: string;
    noShotSelected: string;
    noShotDescription: string;
    compressingImage: string;
    uploadFailed: string;
    keyframeLabel: string;
    shotTitle: string;
    shotRole: string;
    durationSec: string;
    characterSheetOverride: string;
    usingDefaultSheets: (count: number) => string;
    resetToDefaultSheets: string;
    extraVaultItems: string;
    inheritedFromActivity: string;
    cameraAngle: string;
    cameraMotion: string;
    lighting: string;
    lightingNotes: string;
    lightingNotesPlaceholder: string;
    primaryAction: string;
    primaryActionPlaceholder: string;
    audioDialogue: string;
    audioDialoguePlaceholder: string;
    negativePrompt: string;
    negativePromptPlaceholder: string;
    tabs: {
      shot: string;
      compiler: string;
      takes: (count: number) => string;
    };
    activeRefsSummary: (count: number) => string;
    manageRefsButton: string;
    saveActionFailed: string;
    viewPrompt: string;
    changePreset: string;
    presetsLabel: string;
    presets: {
      hook: string;
      broll: string;
      pov: string;
      cta: string;
    };
    advancedSectionToggle: string;
  };
  compiler: {
    heading: string;
    modeLabels: Record<CompilerMode, string>;
    customOverride: string;
    copyPrompt: string;
    copied: string;
    copiedMainToast: (label: string) => string;
    copiedNegativeToast: (label: string) => string;
    clipboardDenied: string;
    resetToAuto: string;
    override: string;
    negativePrompt: string;
    includeRefTagsLabel: string;
    refSlotsBarLabel: string;
    clickRefToCopyHint: string;
    clickRefToInsertHint: string;
    taglines: Record<CompilerTarget, string>;
  };
  take: {
    heading: string;
    historyHeading: (count: number) => string;
    saveTakeButton: string;
    quickSaveButton: string;
    replaceTakeButton: string;
    addTakeButton: string;
    finalBadge: string;
    setFinalButton: string;
    takeLabelField: string;
    markAsFinalLabel: string;
    localFileLabel: string;
    noLocalFileOption: string;
    connectFolderForMp4Hint: string;
    autoThumbFromVideoHint: string;
    localFileAttachedHeading: string;
    localFileReconnectHint: string;
    noTakeYet: string;
    noTakeHint: string;
    savedAtLabel: (time: string) => string;
    viewSnapshotButton: string;
    deleteTakeButton: string;
    deleteTakeTitle: string;
    deleteTakeDescription: string;
    saveModalTitle: string;
    thumbnailLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    snapshotFreezeHint: string;
    confirmSaveButton: string;
    snapshotModalTitle: string;
    snapshotModalSubtitle: string;
    snapshotIdentityHeading: string;
    snapshotPromptHeading: string;
    snapshotRefsHeading: (count: number) => string;
    snapshotNoRefs: string;
    snapshotKeyframeHeading: string;
    snapshotResultHeading: string;
    snapshotOutdatedBadge: (savedVersion: number, currentVersion: number) => string;
    snapshotDeletedBadge: string;
  };
  cinematography: {
    cameraAngles: Record<CameraAngle, string>;
    cameraMotions: Record<CameraMotion, string>;
    lightingStyles: Record<LightingStyle, string>;
    aspectRatios: Record<AspectRatio, string>;
  };
  referenceBoard: {
    tools: string;
    heading: (count: number) => string;
    exportSheetButton: string;
    exportSuccessToast: (shotCode: string) => string;
    exportNoImagesToast: string;
    exportFailedToast: string;
    syncR2Button: string;
    syncR2Tooltip: string;
    sendToMetaVideoButton: string;
    sendVideoReadyTooltip: string;
    gateReadyLabel: string;
    gateBlockedLabel: (missing: string) => string;
    gateBlockedTooltip: (missing: string) => string;
    gateMissing: {
      image: string;
      prompt: string;
      action: string;
      negativePrompt: string;
    };
    sources: {
      'persona-default': string;
      activity: string;
      'shot-override': string;
    };
    emptyHint: string;
    r2StartFrameLabel: string;
    r2ReadySubtitle: string;
    useAsVideoFrameButton: string;
    remoteMediaHeading: string;
    pinRefButton: string;
    pinModalTitle: string;
    pinModalSubtitle: string;
    searchRefsPlaceholder: string;
    allTypesFilter: string;
    unpinShotRefTooltip: string;
    copiedSlotToast: (slot: string) => string;
    keyframeCardLabel: string;
    startFrameSubtitle: string;
    scopeShotButton: string;
    scopeActivityButton: string;
    noMatchingRefs: string;
    emptyVaultHint: string;
    storyboardHeading: string;
    quickVaultButton: string;
    quickVaultHint: string;
  };
}
