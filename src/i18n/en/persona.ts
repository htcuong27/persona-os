import type { PersonaTranslations } from '../types/persona';

export const EN_PERSONA: PersonaTranslations = {
  persona: {
    profileHeading: 'Persona Profile',
    identityHeading: 'Identity DNA',
    identitySubtitle:
      'Consistent physical appearance, voice, personality, and filming style automatically feed the Dual Prompt Compiler.',
    avatarLabel: 'Avatar',
    nameLabel: 'Persona Name',
    nicheLabel: 'Niche',
    bioLabel: 'Short Bio',
    ageRange: 'Age & Base Look',
    faceAndHair: 'Face & Hair',
    bodyAndBuild: 'Body & Build',
    voiceAndPacing: 'Voice & Pacing',
    personality: 'Personality',
    catchphrases: 'Catchphrases',
    filmingStyle: 'Filming Style',
    placeholders: {
      ageRange: 'e.g. 24-year-old Vietnamese woman',
      faceAndHair: 'e.g. oval face, dark brown eyes, layered chestnut hair with wispy bangs',
      bodyAndBuild: 'e.g. slender 165cm build, relaxed natural posture',
      voiceAndPacing: 'e.g. warm conversational tone, calm morning pacing',
      personality: 'e.g. Warm, grounded minimalist lifestyle creator',
      catchphrases: 'e.g. Good morning everyone...',
      filmingStyle: 'e.g. selfie handheld smartphone vlog, soft natural window light',
    },
    defaultSheetSummary: (count) =>
      count > 0
        ? `${count} default Character Sheet image(s) selected`
        : 'No default Character Sheet selected yet',
  },
  vault: {
    heading: (count) => `Media Vault (${count})`,
    addItem: 'Add Vault Item',
    typeLabels: {
      'character-sheet': 'Character Sheet',
      wardrobe: 'Wardrobe',
      location: 'World / Locations',
      prop: 'Props & Products',
      'supporting-cast': 'Supporting Cast',
    },
    typeShortLabels: {
      'character-sheet': 'Sheet',
      wardrobe: 'Outfit',
      location: 'Location',
      prop: 'Prop',
      'supporting-cast': 'Cast',
    },
    sheetTagLabels: {
      front: 'Front View',
      'three-quarter': '3/4 Angle',
      profile: 'Side Profile',
      'full-body': 'Full Body',
      happy: 'Happy',
      surprised: 'Surprised',
      focused: 'Focused',
      other: 'Other',
    },
    defaultSheetBadge: 'Default',
    setAsDefaultSheet: 'Set as default sheet',
    unsetDefaultSheet: 'Remove from defaults',
    versionBadge: (version) => `v${version}`,
    emptyTitle: 'No items in this category yet',
    emptyDescription:
      'Add Character Sheets, Outfits, Locations, or Props to attach them across daily activities.',
    modalNewTitle: 'Add Media Vault Item',
    modalEditTitle: 'Edit Vault Item',
    typeLabel: 'Category',
    sheetTagLabel: 'Angle / Expression',
    nameLabel: 'Item Name',
    namePlaceholder: 'e.g. Cream Linen Set, Sunlit Kitchen, Matte Espresso Maker...',
    promptDescLabel: 'Prompt Description (Locked English)',
    promptDescPlaceholder:
      'e.g. relaxed cream linen shirt over white tank top, minimal gold hoop earrings...',
    notesLabel: 'Internal Notes / Source / Affiliate Link',
    notesPlaceholder: 'Private creator notes (excluded from compiled prompt)...',
    imageLabel: 'Reference Image',
    versionNoteHint:
      'Changing the image or prompt increments the version (v+1). Previously saved Takes always preserve their original snapshot.',
    deleteTitle: 'Delete item from Media Vault?',
    deleteDescription: (name) =>
      `Remove "${name}" from the Media Vault and active links? Previously saved Takes will retain their frozen reference snapshot.`,
    validationRequired: 'Name and Prompt Description are required.',
    saveFailed: 'Failed to save vault item.',
  },
};
