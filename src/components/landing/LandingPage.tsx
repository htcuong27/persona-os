import { ThemeToggle } from '../layout/ThemeToggle';
import { useState } from 'react';
import { ArrowRight, Clapperboard } from 'lucide-react';
import { SegmentedControl } from '../ui';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { startGoogleSignIn } from '../../utils/authService';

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

const frames = ['linh-avatar', 'loc-kitchen', 'prop-espresso', 'take-2-final'];

export function LandingPage() {
  const { t, language, setLanguage } = useTranslation();
  const authOAuthConfigured = usePersonaStore((s) => s.authOAuthConfigured);
  const authWorkerAvailable = usePersonaStore((s) => s.authWorkerAvailable);
  const sessionRevoked = usePersonaStore((s) => s.sessionRevoked);
  const enterLocalDevMode = usePersonaStore((s) => s.enterLocalDevMode);

  const [selected, setSelected] = useState(0);
  const auth = t.v3.auth;
  const error = new URLSearchParams(window.location.search).get('auth_error');
  const unavailable = authWorkerAvailable && !authOAuthConfigured;

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-6 sm:px-12">
      <header className="sticky top-0 z-20 -mx-6 flex items-center justify-between bg-zinc-950 px-6 py-6 sm:-mx-12 sm:px-12">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <img src="/favicon.svg" alt="" className="size-9" /> Persona OS
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <SegmentedControl
            value={language}
            onChange={(lang) => void setLanguage(lang)}
            options={[{ value: 'vi', label: 'VI' }, { value: 'en', label: 'EN' }]}
            ariaLabel={t.topBar.languageAria}
            variant="subtle"
            size="sm"
          />
        </div>
      </header>
      <main className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-2 lg:gap-16 lg:pb-20">
        <section>
          <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[.18em] text-cyan-300">
            <Clapperboard className="size-4 shrink-0" aria-hidden="true" /> {auth.badge}
          </p>
          <h1 className="font-display mt-6 text-balance text-[clamp(2.45rem,5vw,4.4rem)] font-semibold leading-[1.12] tracking-[-.04em]">
            {auth.heroTitle} <span className="block text-cyan-300">{auth.heroHighlight}</span>
          </h1>
          <p className="mt-5 max-w-md text-pretty leading-relaxed text-zinc-400 sm:text-lg">{auth.heroSubtitle}</p>
          {sessionRevoked && <p role="alert" className="mt-4 text-sm text-amber-300">{auth.sessionRevokedBanner}</p>}
          {(unavailable || error) && (
            <p role="alert" className="mt-4 break-words text-sm text-amber-300">
              {unavailable || error === 'oauth_not_configured' ? auth.oauthNotConfiguredWarning : auth.authErrorGeneric(error ?? '')}
            </p>
          )}
          {!unavailable && (
            <button
              type="button"
              onClick={authWorkerAvailable ? startGoogleSignIn : () => void enterLocalDevMode()}
              className="mt-8 inline-flex items-center gap-3 rounded-xl bg-cyan-300 px-6 py-3.5 text-sm font-semibold text-zinc-950 shadow-sm transition-all duration-150 hover:bg-cyan-200 active:scale-[0.98]"
            >
              {authWorkerAvailable && <GoogleLogo />}
              {authWorkerAvailable ? auth.ctaGoogle : auth.ctaLocalDev}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          )}
          <p className="mt-4 text-xs leading-relaxed text-zinc-400">
            {authWorkerAvailable ? auth.singleSessionNote : auth.localNote}
          </p>
        </section>

        <figure className="relative isolate overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 shadow-xl">
          <img
            src={`/samples/${frames[selected]}.jpg`}
            alt={auth.frames[selected]}
            className="h-[min(68dvh,660px)] min-h-96 w-full object-cover object-[50%_32%] transition-opacity duration-200"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-5 pb-5 pt-20 text-white sm:px-8 sm:pb-8">
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="font-medium text-white">{auth.frames[selected]}</span>
              <span className="font-mono-code text-xs text-white/75">0{selected + 1} / 0{frames.length}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {frames.map((frame, index) => (
                <button
                  key={frame}
                  type="button"
                  aria-pressed={selected === index}
                  aria-label={auth.frames[index]}
                  onClick={() => setSelected(index)}
                  className="overflow-hidden rounded-lg opacity-65 transition-all duration-150 hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2 aria-pressed:ring-cyan-300"
                >
                  <img
                    src={`/samples/${frame}.jpg`}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full object-cover object-[50%_32%]"
                  />
                </button>
              ))}
            </div>
          </figcaption>
        </figure>
      </main>
    </div>
  );
}
