import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Clapperboard,
  Cloud,
  Lock,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { startGoogleSignIn } from '../../utils/authService';
import { Hero3DShowcase } from './Hero3DShowcase';
import { LandingPipelineSection } from './LandingPipelineSection';

function GoogleLogo() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

const STACK_ITEMS = [
  'Flux.1 Pro',
  'Midjourney v6',
  'Kling 1.6',
  'Google Veo 3',
  'Runway Gen-3',
  '9:16 Storyboard',
  'Immutable Multi-Take',
  'Identity DNA Lock',
  'BYOK AI Copilot',
  'Gzip Cloud Sync',
];

export function LandingPage() {
  const { t, language, setLanguage } = useTranslation();
  const authOAuthConfigured = usePersonaStore((s) => s.authOAuthConfigured);
  const authWorkerAvailable = usePersonaStore((s) => s.authWorkerAvailable);
  const sessionRevoked = usePersonaStore((s) => s.sessionRevoked);
  const enterLocalDevMode = usePersonaStore((s) => s.enterLocalDevMode);

  const authErrorCode = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('auth_error');
  }, []);

  const landing = t.v3.auth.landing;

  const features = useMemo(
    () => [
      {
        icon: UserCheck,
        tag: 'DNA · v4',
        accent: 'from-cyan-500/20 to-teal-500/5 border-cyan-500/30 text-cyan-300',
        title: t.v3.auth.feature1Title,
        desc: t.v3.auth.feature1Desc,
      },
      {
        icon: Clapperboard,
        tag: '9:16 · NLE',
        accent: 'from-teal-500/20 to-cyan-500/5 border-teal-500/30 text-teal-300',
        title: t.v3.auth.feature2Title,
        desc: t.v3.auth.feature2Desc,
      },
      {
        icon: BookOpen,
        tag: 'MEMORY · AI',
        accent: 'from-sky-500/20 to-cyan-500/5 border-sky-500/30 text-sky-300',
        title: t.v3.auth.feature3Title,
        desc: t.v3.auth.feature3Desc,
      },
      {
        icon: Cloud,
        tag: 'GZIP · SYNC',
        accent: 'from-emerald-500/20 to-cyan-500/5 border-emerald-500/30 text-emerald-300',
        title: t.v3.auth.feature4Title,
        desc: t.v3.auth.feature4Desc,
      },
    ],
    [t],
  );

  const googleDisabled = authWorkerAvailable && !authOAuthConfigured;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-zinc-950 text-zinc-100">
      {/* Layered ambient volumetric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[560px] bg-[radial-gradient(ellipse_70%_55%_at_50%_-10%,rgba(6,182,212,0.22),rgba(14,165,233,0.08)_45%,transparent_75%)]"
      />

      {/* Sticky Glassmorphic Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/70 bg-zinc-950/75 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
          <a href="#top" className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="Persona OS" className="h-7 w-7 rounded-md" />
            <span className="text-sm font-semibold tracking-tight text-zinc-100">Persona OS</span>
            <span className="hidden rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono-code text-[10px] font-medium text-cyan-300 sm:inline-flex">
              v3 Studio
            </span>
          </a>

          <nav className="hidden items-center gap-6 text-xs font-medium text-zinc-400 md:flex">
            <a href="#studio-stage" className="transition-colors hover:text-zinc-100">
              {landing.navStudio}
            </a>
            <a href="#features" className="transition-colors hover:text-zinc-100">
              {landing.navFeatures}
            </a>
            <a href="#pipeline" className="transition-colors hover:text-zinc-100">
              {landing.navPipeline}
            </a>
          </nav>

          <div className="flex items-center justify-end">
            {/* Language Switcher */}
            <div className="flex items-center rounded-md border border-zinc-800 bg-zinc-900/80 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => void setLanguage('vi')}
                className={`rounded px-2 py-1 font-medium transition-colors ${
                  language === 'vi'
                    ? 'bg-cyan-500 font-semibold text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => void setLanguage('en')}
                className={`rounded px-2 py-1 font-medium transition-colors ${
                  language === 'en'
                    ? 'bg-cyan-500 font-semibold text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* HERO SECTION */}
        <section
          id="studio-stage"
          className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-5 pt-12 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:pt-20 lg:pb-20"
        >
          {/* Left Hero Copy & Auth Actions */}
          <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
            {sessionRevoked && (
              <div className="mb-5 flex w-full max-w-xl items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-left text-xs text-amber-200 backdrop-blur-md">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{t.v3.auth.sessionRevokedBanner}</span>
              </div>
            )}

            {authErrorCode && (
              <div className="mb-5 flex w-full max-w-xl items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-left text-xs text-rose-200 backdrop-blur-md">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>
                  {authErrorCode === 'oauth_not_configured'
                    ? t.v3.auth.oauthNotConfiguredWarning
                    : t.v3.auth.authErrorGeneric(authErrorCode)}
                </span>
              </div>
            )}

            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5 text-[11px] font-medium text-cyan-200 shadow-[0_0_24px_rgba(6,182,212,0.2)] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              <span>{t.v3.auth.badge}</span>
            </div>

            <h1 className="max-w-[18ch] text-balance text-4xl leading-[1.08] font-semibold tracking-[-0.045em] text-zinc-100 sm:text-5xl lg:text-[clamp(3rem,4.3vw,3.65rem)]">
              {t.v3.auth.heroTitle}{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
                {t.v3.auth.heroHighlight}
              </span>
            </h1>

            <p className="mt-6 max-w-[52ch] text-pretty text-sm leading-relaxed text-zinc-400 sm:text-base">
              {t.v3.auth.heroSubtitle}
            </p>

            {/* Primary CTA Stack */}
            <div className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto lg:items-start">
              <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                <button
                  type="button"
                  onClick={startGoogleSignIn}
                  disabled={googleDisabled}
                  className="inline-flex items-center gap-3 rounded-xl border border-white/80 bg-white px-6 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_12px_40px_-10px_rgba(34,211,238,0.65)] transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <GoogleLogo />
                  <span>{t.v3.auth.ctaGoogle}</span>
                </button>

                {!authWorkerAvailable && (
                  <button
                    type="button"
                    onClick={() => void enterLocalDevMode()}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-700/90 bg-zinc-900/90 px-4 py-3.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-cyan-400/60 hover:bg-zinc-800/90"
                  >
                    <span>{t.v3.auth.ctaLocalDev}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-cyan-300" />
                  </button>
                )}
              </div>

              {googleDisabled && (
                <p className="max-w-md text-[11px] text-amber-400">
                  {t.v3.auth.oauthNotConfiguredWarning}
                </p>
              )}

              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
                <Lock className="h-3 w-3 shrink-0 text-zinc-400" />
                <span>{t.v3.auth.singleSessionNote}</span>
              </p>
            </div>
          </div>

          <div className="relative isolate w-full rounded-3xl border border-cyan-400/15 bg-zinc-900/35 px-2 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:px-6 lg:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(8,145,178,0.18),transparent_72%)]"
            />
            <Hero3DShowcase />
          </div>
        </section>

        <section className="border-y border-zinc-800/70 bg-zinc-950/60 py-6 backdrop-blur-md">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <p className="mb-4 text-center font-mono-code text-[10px] tracking-[0.2em] text-zinc-500 uppercase">
              {landing.marqueeLabel}
            </p>
            <ul className="flex flex-wrap justify-center gap-2">
              {STACK_ITEMS.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-800/90 bg-zinc-900/70 px-3 py-1.5 font-mono-code text-[11px] text-zinc-300"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400/80" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="features" className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono-code text-[10px] font-medium tracking-wider text-cyan-300 uppercase">
              {landing.featuresEyebrow}
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-zinc-100 sm:text-4xl">
              {landing.featuresHeading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
              {landing.featuresSubheading}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, tag, accent, title, desc }) => (
              <article
                key={title}
                className="flex h-full flex-col justify-between rounded-2xl border border-zinc-800/90 bg-zinc-900/70 p-5 backdrop-blur-xl"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border bg-gradient-to-br ${accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-md border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 font-mono-code text-[10px] text-zinc-400">
                      {tag}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{desc}</p>
                </div>

                <div className="mt-5 h-px w-full bg-gradient-to-r from-cyan-500/40 via-zinc-800 to-transparent" />
              </article>
            ))}
          </div>
        </section>

        {/* INTERACTIVE 3-STAGE STUDIO PIPELINE */}
        <LandingPipelineSection />

        <section className="mx-auto w-full max-w-6xl px-5 pt-8 pb-20 sm:px-6 sm:pb-28">
          <div className="relative overflow-hidden rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-cyan-950/55 via-zinc-900/90 to-sky-950/45 px-6 py-12 text-center shadow-[0_24px_80px_-24px_rgba(6,182,212,0.45)] backdrop-blur-xl sm:px-12 sm:py-16">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-mono-code text-[10px] font-semibold tracking-wider text-cyan-200 uppercase">
              <Sparkles className="h-3 w-3" />
              {landing.ctaSectionEyebrow}
            </span>

            <h2 className="mx-auto mt-4 max-w-2xl text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {landing.ctaSectionTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-300">
              {landing.ctaSectionSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startGoogleSignIn}
                disabled={googleDisabled}
                className="inline-flex items-center gap-3 rounded-xl border border-white/80 bg-white px-6 py-3.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-cyan-500/25 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <GoogleLogo />
                <span>{t.v3.auth.ctaGoogle}</span>
              </button>

              {!authWorkerAvailable && (
                <button
                  type="button"
                  onClick={() => void enterLocalDevMode()}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950/80 px-5 py-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/60 hover:text-white"
                >
                  <span>{t.v3.auth.ctaLocalDev}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-cyan-300" />
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 border-t border-zinc-800/70 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <img src="/favicon.svg" alt="Persona OS" className="h-5 w-5 rounded" />
            <span className="font-medium text-zinc-300">Persona OS</span>
          </div>
          <p className="text-center sm:text-right">{landing.footerTagline}</p>
        </div>
      </footer>
    </div>
  );
}
