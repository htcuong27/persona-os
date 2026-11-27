import type {
  AspectRatio,
  AssetType,
  CameraAngle,
  CameraMotion,
  CompilerTarget,
  LightingStyle,
} from '../types/models';

export interface Translations {
  common: {
    confirm: string;
    cancel: string;
    save: string;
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
  };
  topBar: {
    sceneCount: (count: number) => string;
    shotCount: (count: number) => string;
    viewModeAria: string;
    gridView: string;
    listView: string;
    import: string;
    importTitle: string;
    export: string;
    exportTitle: string;
    printPdf: string;
    printPdfTitle: string;
    languageAria: string;
    exportedToast: (fileName: string) => string;
    exportFailed: string;
    importFailed: string;
  };
  projects: {
    heading: (count: number) => string;
    newProject: string;
    projectNamePlaceholder: string;
    create: string;
    saveName: string;
    renameProject: string;
    deleteProject: string;
    deleteTitle: string;
    deleteDescription: (name: string) => string;
    deleteConfirm: string;
    untitledProject: string;
  };
  assets: {
    heading: (count: number) => string;
    addAsset: string;
    filterAll: string;
    filterChar: string;
    filterEnv: string;
    filterStyle: string;
    typeLabels: Record<AssetType, string>;
    typeShortLabels: Record<AssetType, string>;
    emptyTitle: string;
    emptyFilteredTitle: string;
    emptyDescription: string;
    linkToShot: string;
    unlinkFromShot: string;
    editAsset: string;
    deleteAsset: string;
    deleteTitle: string;
    deleteDescription: (name: string) => string;
    deleteConfirm: string;
    modalNewTitle: string;
    modalEditTitle: string;
    closeModalAria: string;
    nameLabel: string;
    namePlaceholder: string;
    promptDescLabel: string;
    promptDescPlaceholder: string;
    notesLabel: string;
    notesHint: string;
    notesPlaceholder: string;
    saveChanges: string;
    createAsset: string;
    validationRequired: string;
    saveFailed: string;
  };
  storyboard: {
    selectOrCreate: string;
    heading: string;
    addScene: string;
    emptyTitle: string;
    emptyDescription: string;
    createFirstScene: string;
    firstSceneDefaultTitle: string;
    sceneDefaultTitle: (index: number) => string;
    shotDefaultTitle: (index: number) => string;
    copySuffix: string;
    expandScene: string;
    collapseScene: string;
    shotCount: (count: number) => string;
    addShot: string;
    renameScene: string;
    deleteScene: string;
    noShotsInScene: string;
    createFirstShot: string;
    deleteSceneTitle: string;
    deleteSceneDescription: (title: string, shotCount: number) => string;
    deleteSceneConfirm: string;
    moveEarlier: string;
    moveLater: string;
    moveUp: string;
    moveDown: string;
    duplicateShot: string;
    deleteShot: string;
    noActionYet: string;
    noActionShort: string;
  };
  inspector: {
    heading: string;
    noShotSelected: string;
    noShotDescription: string;
    compressingKeyframe: string;
    uploadKeyframeFailed: string;
    keyframeLabel: string;
    shotTitle: string;
    durationSec: string;
    linkedAssets: (count: number) => string;
    noAssetsHint: string;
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
  };
  compiler: {
    heading: string;
    customOverride: string;
    copyPrompt: string;
    copied: string;
    copiedMainToast: (label: string) => string;
    copiedNegativeToast: (label: string) => string;
    clipboardDenied: string;
    overrideActiveTitle: string;
    resetToAuto: string;
    override: string;
    negativePrompt: string;
    taglines: Record<CompilerTarget, string>;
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
  print: {
    subtitle: string;
    aspect: string;
    compiler: string;
    assetBible: (count: number) => string;
    noShotsInScene: string;
    camera: string;
    lighting: string;
    assets: string;
    action: string;
    audioDialogue: string;
    promptTitle: (label: string, isOverridden: boolean) => string;
    negative: string;
  };
  toast: {
    dismissAria: string;
    loadFailed: string;
    createdProject: (name: string) => string;
    renamedProject: (name: string) => string;
    deletedProject: (name: string) => string;
    addedAsset: (name: string) => string;
    updatedAsset: (name: string) => string;
    deletedAsset: (name: string) => string;
    addedScene: (title: string) => string;
    deletedScene: (title: string) => string;
    duplicatedShot: (title: string) => string;
    deletedShot: (title: string) => string;
    resetPrompt: string;
    importedProject: (name: string) => string;
  };
  cinematography: {
    cameraAngles: Record<CameraAngle, string>;
    cameraMotions: Record<CameraMotion, string>;
    lightingStyles: Record<LightingStyle, string>;
    aspectRatios: Record<AspectRatio, string>;
  };
}
