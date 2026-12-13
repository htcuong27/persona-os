export interface AuthTranslations {
  auth: {
    badge: string;
    heroTitle: string;
    heroHighlight: string;
    heroSubtitle: string;
    ctaGoogle: string;
    ctaLocalDev: string;
    singleSessionNote: string;
    oauthNotConfiguredWarning: string;
    sessionRevokedBanner: string;
    sessionRevokedToast: string;
    authErrorGeneric: (code: string) => string;
    signOut: string;
    localNote: string;
    frames: string[];
  };
}
