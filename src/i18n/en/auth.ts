import type { AuthTranslations } from '../types/auth';

export const EN_AUTH: AuthTranslations = {
  auth: {
    badge: 'AI video studio',
    heroTitle: 'One character.',
    heroHighlight: 'Many stories.',
    heroSubtitle: 'Keep your character consistent across episodes. Plan your schedule, write shot prompts and track posts across four channels.',
    ctaGoogle: 'Sign in with Google',
    ctaLocalDev: 'Continue locally',
    singleSessionNote: 'One active session per account.',
    oauthNotConfiguredWarning:
      'Google OAuth Client ID/Secret are not configured on Cloudflare Worker yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable Google Sign-In.',
    sessionRevokedBanner:
      'Your session ended because this account was signed in on another device (max 1 active device at a time).',
    sessionRevokedToast: 'Signed in on another device — sync paused.',
    authErrorGeneric: (code) => `Google Sign-In failed (${code}). Please try again.`,
    signOut: 'Sign out',
    localNote: 'Your work is stored in this browser on this device.',
    frames: ['Character · Linh An', 'Location · Kitchen', 'Prop · Espresso machine', 'Sample shot · Morning coffee'],
  },
};
