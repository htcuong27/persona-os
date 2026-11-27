import type { Asset, Project, Scene } from '../types/models';
import { createId } from '../utils/id';

export function createSeedProject(): Project {
  const now = Date.now();
  const projectId = createId('proj');

  const charKaelen: Asset = {
    id: createId('asset'),
    type: 'character',
    name: 'Kaelen (Courier)',
    promptDescription:
      'a weathered 30-year-old East Asian male courier with short wet black hair, subtle scar across his left eyebrow, wearing a matte charcoal waterproof techwear trench coat with glowing amber collar seam',
    notes: 'Main protagonist. Keep coat damp with rain droplets.',
    createdAt: now,
    updatedAt: now,
  };

  const charMira: Asset = {
    id: createId('asset'),
    type: 'character',
    name: 'Mira (Holo-Mechanic)',
    promptDescription:
      'a sharp-eyed 26-year-old woman with cropped silver-streaked hair, wearing a grease-stained olive utility vest over a dark turtleneck and translucent cyan optical visor pushed onto her forehead',
    notes: 'Appears in Scene 2 workshop hand-off.',
    createdAt: now,
    updatedAt: now,
  };

  const envAlley: Asset = {
    id: createId('asset'),
    type: 'environment',
    name: 'Neo-Kowloon Rain Alley',
    promptDescription:
      'a narrow rain-slicked futuristic Kowloon back-alley at midnight, towering vertical holographic billboards in cyan and magenta reflecting on dark wet asphalt puddles, rising steam vents, tangled overhead cables',
    notes: 'Primary exterior location.',
    createdAt: now,
    updatedAt: now,
  };

  const styleNoir: Asset = {
    id: createId('asset'),
    type: 'style',
    name: '35mm Anamorphic Neo-Noir',
    promptDescription:
      'shot on 35mm anamorphic cinema lens, shallow depth of field, subtle halation on neon highlights, fine film grain, Blade Runner inspired color grade with deep teal shadows and warm amber accents',
    notes: 'Apply across all shots for visual cohesion.',
    createdAt: now,
    updatedAt: now,
  };

  const scene1Id = createId('scene');
  const scene2Id = createId('scene');

  const scenes: Scene[] = [
    {
      id: scene1Id,
      order: 0,
      title: 'Scene 1 — Arrival in the Rain',
      summary: 'Kaelen navigates the drenched alley clutching an encrypted memory drive.',
      collapsed: false,
      shots: [
        {
          id: createId('shot'),
          sceneId: scene1Id,
          order: 0,
          title: 'Alleyway Establishing Descent',
          durationSec: 5,
          assetIds: [envAlley.id, styleNoir.id],
          cameraAngle: 'establishing',
          cameraMotion: 'crane-jib',
          lighting: 'neon-cyberpunk',
          lightingNotes: 'wet asphalt specular reflections, drifting steam catching cyan light',
          action:
            'Camera descends smoothly from high above the neon signs down into the misty rain-drenched alleyway as heavy rain streaks through beams of magenta light.',
          audioDialogue:
            'Ambient: heavy rain pattering on metal awnings, distant low-frequency city hum and faint electric buzz of neon tubes.',
          promptOverrides: {},
          createdAt: now,
          updatedAt: now,
        },
        {
          id: createId('shot'),
          sceneId: scene1Id,
          order: 1,
          title: 'Kaelen Striding Through Steam',
          durationSec: 6,
          assetIds: [charKaelen.id, envAlley.id, styleNoir.id],
          cameraAngle: 'medium-shot',
          cameraMotion: 'tracking',
          lighting: 'neon-cyberpunk',
          action:
            'Kaelen walks briskly toward camera through rising steam, glancing over his shoulder while gripping a small brushed-titanium drive case against his chest.',
          audioDialogue:
            'SFX: rhythmic wet footsteps splashing in shallow puddles, muffled synth bass pulsing from a nearby club.',
          promptOverrides: {},
          createdAt: now,
          updatedAt: now,
        },
      ],
    },
    {
      id: scene2Id,
      order: 1,
      title: 'Scene 2 — The Data Hand-off',
      summary: 'Under a flickering awning, Kaelen meets Mira to transfer the drive.',
      collapsed: false,
      shots: [
        {
          id: createId('shot'),
          sceneId: scene2Id,
          order: 0,
          title: 'Close-Up Drive Exchange',
          durationSec: 4,
          assetIds: [charKaelen.id, charMira.id, styleNoir.id],
          cameraAngle: 'close-up',
          cameraMotion: 'dolly-in',
          lighting: 'moody-chiaroscuro',
          lightingNotes: 'soft cyan glow from the drive status LED illuminating their fingers',
          action:
            'Kaelen slides the titanium drive across a rain-beaded steel counter; Mira catches it with gloved fingers and flips open a compact diagnostic reader.',
          audioDialogue:
            'Dialogue (Mira, hushed): "Tell me nobody followed you down Sector Four." SFX: crisp metallic click of the drive docking.',
          promptOverrides: {},
          createdAt: now,
          updatedAt: now,
        },
        {
          id: createId('shot'),
          sceneId: scene2Id,
          order: 1,
          title: 'Mira Spots Drone Searchlight',
          durationSec: 5,
          assetIds: [charMira.id, envAlley.id, styleNoir.id],
          cameraAngle: 'low-angle',
          cameraMotion: 'handheld',
          lighting: 'backlit-silhouette',
          lightingNotes: 'harsh white patrol searchlight sweeping across the misty alley behind her',
          action:
            'Mira pulls down her cyan optical visor and looks up sharply as a blinding patrol drone searchlight sweeps across the wet alley walls behind her.',
          audioDialogue:
            'SFX: rising whine of twin drone rotors overhead, sudden electronic chime from Mira visor.',
          promptOverrides: {},
          createdAt: now,
          updatedAt: now,
        },
      ],
    },
  ];

  return {
    id: projectId,
    name: 'Neon Rain — Cyberpunk Short',
    description: 'Demo neo-noir short film showcasing character consistency and multi-model prompt compilation.',
    aspectRatio: '16:9',
    defaultCompiler: 'veo-3.1',
    assets: [charKaelen, charMira, envAlley, styleNoir],
    scenes,
    createdAt: now,
    updatedAt: now,
  };
}

export function createEmptyProject(name: string, description?: string): Project {
  const now = Date.now();
  return {
    id: createId('proj'),
    name: name.trim() || 'Untitled Project',
    description: description?.trim() || undefined,
    aspectRatio: '16:9',
    defaultCompiler: 'veo-3.1',
    assets: [],
    scenes: [
      {
        id: createId('scene'),
        order: 0,
        title: 'Scene 1 — Opening',
        collapsed: false,
        shots: [],
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}
