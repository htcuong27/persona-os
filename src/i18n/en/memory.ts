import type { MemoryTranslations } from '../types/memory';

export const EN_MEMORY: MemoryTranslations = {
  memory: {
    heading: 'Story Arcs & Continuity Log',
    subtitle:
      'Group episodes into multi-part story arcs and browse your persona’s full chronological memory.',
    addArcButton: 'New Story Arc',
    addLogButton: 'Add Memory Milestone',
    arcsSectionTitle: (count) => `Story Arcs (${count})`,
    showAllArcs: 'All Story Arcs',
    emptyArcsTitle: 'No Story Arcs yet',
    emptyArcsDescription:
      'Create a multi-episode storyline (e.g. "30-Day Home Espresso Journey") to connect activities into cohesive arcs.',
    arcStatuses: {
      active: 'Active',
      paused: 'Paused',
      completed: 'Completed',
    },
    arcEpisodeCount: (episodes, ready) => `${episodes} eps · ${ready} ready`,
    arcEpisodesHeading: (count) => `Activities in this Story Arc (${count})`,
    newArcTitle: 'New Story Arc',
    editArcTitle: 'Edit Story Arc',
    arcTitleLabel: 'Story Arc Title',
    arcTitlePlaceholder: 'e.g. Upgrading the Home Coffee Corner...',
    arcDescLabel: 'Arc Goal & Narrative Beat',
    arcDescPlaceholder: 'Describe the premise, turning points, and direction of this storyline...',
    arcStatusLabel: 'Arc Status',
    arcColorLabel: 'Accent Color',
    startDateLabel: 'Start Date',
    endDateLabel: 'Target End Date',
    deleteArcTitle: 'Delete Story Arc?',
    deleteArcDescription: (title) =>
      `Delete "${title}"? Linked activities and memory notes will be preserved (only unlinked from this arc).`,
    linkedArcLabel: 'Story Arc',
    noArcOption: '— No Story Arc —',
    continuityLogHeading: (count) => `Chronological Continuity Log (${count})`,
    searchLogPlaceholder: 'Search memories, events, dates...',
    emptyLogTitle: 'No Continuity Log entries yet',
    emptyLogDescription:
      'Add continuity notes on activities or log standalone milestones to maintain consistent canon across episodes.',
    sourceActivity: 'Activity Note',
    sourceMilestone: 'Milestone',
    newLogTitle: 'Add Continuity Milestone',
    editLogTitle: 'Edit Continuity Milestone',
    logTitleLabel: 'Event / Milestone Title',
    logTitlePlaceholder: 'e.g. Adopted Mochi the cat, Bought new espresso maker...',
    logContentLabel: 'Canon Details to Remember',
    logContentPlaceholder: 'Record the fact, emotional beat, or payoff for future episodes...',
    deleteLogTitle: 'Delete Continuity Milestone?',
    deleteLogDescription: (title) => `Delete milestone "${title}" from the Continuity Log?`,
  },
};
