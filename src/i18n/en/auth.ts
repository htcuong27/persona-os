import type { AuthTranslations } from '../types/auth';

export const EN_AUTH: AuthTranslations = {
  auth: {
    badge: 'AI Persona Studio · 9:16 Production OS',
    heroTitle: 'Build & operate',
    heroHighlight: 'consistent AI Personas like a real studio',
    heroSubtitle:
      'Manage Identity DNA, Media Vault, Story Arcs, Continuity Memory, 9:16 Multi-Take Prompt Compilers (Flux, Kling, Veo), and 4-channel Publishing — each Google account gets its own isolated Studio.',
    ctaGoogle: 'Sign in with Google to open Studio',
    ctaLocalDev: 'Continue in Local Dev Mode (localhost)',
    singleSessionNote:
      'Each account allows at most 1 active session at a time to prevent cross-device sync conflicts.',
    oauthNotConfiguredWarning:
      'Google OAuth Client ID/Secret are not configured on Cloudflare Worker yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable Google Sign-In.',
    sessionRevokedBanner:
      'Your session ended because this account was signed in on another device (max 1 active device at a time).',
    sessionRevokedToast: 'Signed in on another device — sync paused.',
    authErrorGeneric: (code) => `Google Sign-In failed (${code}). Please try again.`,
    signOut: 'Sign out',
    feature1Title: 'Identity DNA & Media Vault',
    feature1Desc: 'Lock face, wardrobe, locations, and versioned character reference sheets.',
    feature2Title: '9:16 Multi-Take Studio',
    feature2Desc: 'Compile prompts for Flux, Midjourney, Kling, Veo, Runway with immutable Takes.',
    feature3Title: 'Story Arcs & Living Memory',
    feature3Desc: 'Track arcs, continuity logs, and generate memory-aware scripts with AI Copilot.',
    feature4Title: 'Hybrid Local / Remote Sync',
    feature4Desc: 'Fast browser-first storage with hash-diffed, Gzip-compressed scheduled Cloud Push.',
    landing: {
      navFeatures: 'Features',
      navPipeline: '3-Stage Flow',
      navStudio: '9:16 Studio',
      scrollHint: 'Scroll to explore Studio architecture',
      stageLiveBadge: 'LIVE 9:16 STAGE',
      stagePersonaName: 'Linh Dan · AI Idol',
      stageShotLabel: 'SHOT 01 · HOOK 3S',
      stageDnaTitle: 'Identity DNA',
      stageDnaLock: 'Face Lock 99.4%',
      stageTakeTitle: 'Multi-Take Snapshot',
      stageTakeFinal: 'Take #3 · FINAL',
      stageCompilerLabel: 'Dual Prompt Compiler',
      stageInteractiveHint: 'Choose an engine to update the preview',
      marqueeLabel: 'Built for the modern AI video production stack',
      featuresEyebrow: 'Core Architecture',
      featuresHeading: 'Everything you need to run a living AI Persona',
      featuresSubheading:
        'From immutable visual DNA and multi-model prompt compiling to blazing-fast local storage and encrypted Cloud Sync.',
      pipelineEyebrow: 'End-to-End Studio Flow',
      pipelineHeading: 'Three seamless stages from spark to 4-channel rollout',
      pipelineSubheading:
        'Zero-friction handoffs across Script, Gen AI, and Publishing — crafted for both solo creators and production teams.',
      pipelineStep1Tag: 'STAGE 01',
      pipelineStep1Title: 'Script & Living Memory',
      pipelineStep1Desc:
        'Plot long-running Story Arcs, attach versioned outfits & locations from Media Vault, and let AI Copilot draft episodes from Continuity Memory.',
      pipelineStep1Bullets: [
        'Story Arcs & Continuity Logs that keep lore consistent',
        '5-view Planner: Calendar, Kanban, Table, Matrix & Timeline',
        'BYOK / Offline AI Copilot with automatic DNA injection',
      ],
      pipelineStep2Tag: 'STAGE 02',
      pipelineStep2Title: '9:16 Multi-Take Gen AI',
      pipelineStep2Desc:
        'Compile tailored prompts for Flux, Midjourney, Kling, Veo, and Runway. Every render is frozen as an immutable Take with exact Vault snapshots.',
      pipelineStep2Bullets: [
        'Dual Prompt Compiler separating Keyframe Image & Video Motion',
        'Immutable Multi-Take history — never lose a winning seed',
        'Lightweight local MP4 linking without bloating browser storage',
      ],
      pipelineStep3Tag: 'STAGE 03',
      pipelineStep3Title: 'Content Pack & 4-Channel Rollout',
      pipelineStep3Desc:
        'Ship synchronized hooks, captions, and hashtags across TikTok, Reels, YouTube Shorts, and Facebook — backed by performance tracking & Cloud Sync.',
      pipelineStep3Bullets: [
        'Unified 4-platform publishing matrix in a single workspace',
        'Track views, retention & engagement to inform future arcs',
        'Hybrid Local-First + Gzip-compressed scheduled Cloud Auto-Push',
      ],
      ctaSectionEyebrow: 'Ready to launch your studio?',
      ctaSectionTitle: 'Bring your consistent AI Persona to life today',
      ctaSectionSubtitle:
        'Start instantly with browser-first IndexedDB speed. Sign in with Google for your own isolated Cloud-synced Studio.',
      footerTagline: 'Local-First AI Persona Production OS · Built for 9:16 vertical storytelling.',
    },
  },
};
