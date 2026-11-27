import type {
  AspectRatio,
  AssetType,
  CameraAngle,
  CameraMotion,
  CompilerTarget,
  LightingStyle,
} from '../types/models';

export interface OptionMeta<T extends string> {
  value: T;
  label: string;
  promptPhrase: string;
}

export const ASSET_TYPE_OPTIONS: ReadonlyArray<{ value: AssetType; label: string }> = [
  { value: 'character', label: 'Character' },
  { value: 'environment', label: 'Environment' },
  { value: 'style', label: 'Style' },
];

export const ASPECT_RATIO_OPTIONS: ReadonlyArray<{ value: AspectRatio; label: string }> = [
  { value: '16:9', label: '16:9 Widescreen' },
  { value: '9:16', label: '9:16 Vertical' },
  { value: '1:1', label: '1:1 Square' },
  { value: '2.39:1', label: '2.39:1 Anamorphic' },
];

export const COMPILER_TARGETS: ReadonlyArray<{
  value: CompilerTarget;
  label: string;
  shortLabel: string;
}> = [
  { value: 'veo-3.1', label: 'Veo 3.1', shortLabel: 'Veo 3.1' },
  { value: 'kling-3.0', label: 'Kling 3.0', shortLabel: 'Kling 3.0' },
  { value: 'runway-gen-4.5', label: 'Runway Gen-4.5', shortLabel: 'Runway 4.5' },
  { value: 'wan-ltx', label: 'Wan 2.2 / LTX-2.5', shortLabel: 'Wan / LTX' },
];

export const CAMERA_ANGLE_OPTIONS: ReadonlyArray<OptionMeta<CameraAngle>> = [
  { value: 'eye-level', label: 'Eye Level', promptPhrase: 'eye-level shot' },
  { value: 'low-angle', label: 'Low Angle', promptPhrase: 'low-angle hero shot looking slightly upward' },
  { value: 'high-angle', label: 'High Angle', promptPhrase: 'high-angle shot looking downward' },
  { value: 'birds-eye', label: "Bird's Eye", promptPhrase: "top-down bird's-eye overhead shot" },
  { value: 'dutch-angle', label: 'Dutch Angle', promptPhrase: 'tilted Dutch angle shot' },
  { value: 'over-the-shoulder', label: 'Over the Shoulder', promptPhrase: 'over-the-shoulder shot' },
  { value: 'pov', label: 'First-Person POV', promptPhrase: 'first-person POV camera shot' },
  { value: 'close-up', label: 'Close-Up', promptPhrase: 'intimate close-up shot' },
  { value: 'extreme-close-up', label: 'Extreme Close-Up', promptPhrase: 'extreme macro close-up shot' },
  { value: 'medium-shot', label: 'Medium Shot', promptPhrase: 'medium shot framing from the waist up' },
  { value: 'wide-shot', label: 'Wide Shot', promptPhrase: 'expansive wide shot' },
  { value: 'establishing', label: 'Establishing Shot', promptPhrase: 'cinematic establishing wide shot' },
];

export const CAMERA_MOTION_OPTIONS: ReadonlyArray<OptionMeta<CameraMotion>> = [
  { value: 'static', label: 'Static / Locked-off', promptPhrase: 'locked-off static tripod camera' },
  { value: 'pan-left', label: 'Pan Left', promptPhrase: 'smooth horizontal pan left' },
  { value: 'pan-right', label: 'Pan Right', promptPhrase: 'smooth horizontal pan right' },
  { value: 'tilt-up', label: 'Tilt Up', promptPhrase: 'slow vertical camera tilt up' },
  { value: 'tilt-down', label: 'Tilt Down', promptPhrase: 'slow vertical camera tilt down' },
  { value: 'zoom-in', label: 'Zoom In', promptPhrase: 'gradual optical zoom in' },
  { value: 'zoom-out', label: 'Zoom Out', promptPhrase: 'gradual optical zoom out' },
  { value: 'dolly-in', label: 'Dolly In', promptPhrase: 'slow cinematic dolly push-in toward the subject' },
  { value: 'dolly-out', label: 'Dolly Out', promptPhrase: 'steady dolly pull-back revealing the surroundings' },
  { value: 'tracking', label: 'Tracking Shot', promptPhrase: 'fluid lateral tracking camera following the subject' },
  { value: 'handheld', label: 'Handheld', promptPhrase: 'subtle organic handheld camera movement with natural micro-shake' },
  { value: 'orbit', label: 'Orbit / Arc', promptPhrase: 'smooth 180-degree orbital arc around the subject' },
  { value: 'drone-aerial', label: 'Drone Aerial', promptPhrase: 'sweeping aerial drone glide shot' },
  { value: 'crane-jib', label: 'Crane / Jib', promptPhrase: 'elevating cinematic crane jib movement' },
];

export const LIGHTING_STYLE_OPTIONS: ReadonlyArray<OptionMeta<LightingStyle>> = [
  { value: 'natural-daylight', label: 'Natural Daylight', promptPhrase: 'crisp natural daylight with balanced shadows' },
  { value: 'golden-hour', label: 'Golden Hour', promptPhrase: 'warm golden hour sunlight with long soft shadows and subtle lens flare' },
  { value: 'blue-hour', label: 'Blue Hour', promptPhrase: 'cool twilight blue hour ambient lighting' },
  { value: 'neon-cyberpunk', label: 'Neon Cyberpunk', promptPhrase: 'saturated cyan and magenta neon reflections cutting through humid night air' },
  { value: 'moody-chiaroscuro', label: 'Moody Chiaroscuro', promptPhrase: 'high-contrast moody chiaroscuro lighting with deep shadows' },
  { value: 'soft-overcast', label: 'Soft Overcast', promptPhrase: 'diffused soft overcast sky light with gentle contrast' },
  { value: 'studio-three-point', label: 'Studio Three-Point', promptPhrase: 'clean cinematic three-point studio key, fill, and rim lighting' },
  { value: 'backlit-silhouette', label: 'Backlit Silhouette', promptPhrase: 'dramatic strong backlighting carving a glowing rim silhouette' },
  { value: 'candlelight-warm', label: 'Warm Candlelight', promptPhrase: 'flickering warm amber practical candlelight' },
  { value: 'harsh-noir', label: 'Harsh Film Noir', promptPhrase: 'stark film noir hard-edged shadows and venetian light shafts' },
];
