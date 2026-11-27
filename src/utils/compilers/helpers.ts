import {
  CAMERA_ANGLE_OPTIONS,
  CAMERA_MOTION_OPTIONS,
  LIGHTING_STYLE_OPTIONS,
} from '../../constants/cinematography';
import type { Asset, CameraAngle, CameraMotion, LightingStyle } from '../../types/models';

export interface GroupedAssets {
  characters: Asset[];
  environments: Asset[];
  styles: Asset[];
}

export function groupAssetsByType(assets: Asset[]): GroupedAssets {
  const characters: Asset[] = [];
  const environments: Asset[] = [];
  const styles: Asset[] = [];

  for (const asset of assets) {
    if (asset.type === 'character') characters.push(asset);
    else if (asset.type === 'environment') environments.push(asset);
    else if (asset.type === 'style') styles.push(asset);
  }

  return { characters, environments, styles };
}

export function getCameraAnglePhrase(angle: CameraAngle): string {
  return CAMERA_ANGLE_OPTIONS.find((opt) => opt.value === angle)?.promptPhrase ?? angle;
}

export function getCameraMotionPhrase(motion: CameraMotion): string {
  return CAMERA_MOTION_OPTIONS.find((opt) => opt.value === motion)?.promptPhrase ?? motion;
}

export function getLightingPhrase(lighting: LightingStyle): string {
  return LIGHTING_STYLE_OPTIONS.find((opt) => opt.value === lighting)?.promptPhrase ?? lighting;
}

export function cleanSentence(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  return trimmed.replace(/[.]+$/, '');
}

export function capitalizeFirst(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function mergeNegativePrompts(defaults: string[], custom?: string): string {
  const parts = [...defaults];
  if (custom && custom.trim()) {
    parts.push(custom.trim());
  }
  return parts.join(', ');
}
