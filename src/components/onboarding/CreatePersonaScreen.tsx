import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Sparkles, Upload, UserPlus } from 'lucide-react';
import { EMPTY_IDENTITY_DNA } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { parseAndPreparePersonaImport } from '../../utils/exportImport';

export function CreatePersonaScreen() {
  const createPersona = usePersonaStore((s) => s.createPersona);
  const loadSamplePersona = usePersonaStore((s) => s.loadSamplePersona);
  const importPersonaPayload = usePersonaStore((s) => s.importPersonaPayload);
  const addToast = usePersonaStore((s) => s.addToast);
  const isLoading = usePersonaStore((s) => s.isLoading);
  const { t, language, setLanguage } = useTranslation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [niche, setNiche] = useState('');
  const [bio, setBio] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [faceAndHair, setFaceAndHair] = useState('');
  const [filmingStyle, setFilmingStyle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.onboarding.validationNameRequired);
      return;
    }
    setError(null);
    await createPersona({
      name,
      niche,
      bio,
      identity: {
        ...EMPTY_IDENTITY_DNA,
        ageRange: ageRange.trim(),
        faceAndHair: faceAndHair.trim(),
        filmingStyle: filmingStyle.trim(),
      },
    });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const bundle = await parseAndPreparePersonaImport(file);
      await importPersonaPayload(
        bundle.persona,
        bundle.vaultItems,
        bundle.activities,
        bundle.mediaRecords,
        {
          storyArcs: bundle.storyArcs,
          continuityEntries: bundle.continuityEntries,
          routineTemplates: bundle.routineTemplates,
        },
      );
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.topBar.importFailed, 'error');
    }
  };

  return (
    <div className="flex min-h-screen w-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="flex h-12 items-center justify-between border-b border-zinc-800/80 px-6">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-xs font-bold text-white">
            P
          </span>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">Persona OS</span>
          <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono-code text-[10px] text-indigo-300 ring-1 ring-indigo-500/30">
            V2
          </span>
        </div>

        <div
          className="inline-flex items-center rounded-md border border-zinc-800 bg-zinc-900 p-0.5 text-[11px]"
          aria-label={t.topBar.languageAria}
        >
          {(['vi', 'en'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => void setLanguage(lang)}
              className={`rounded px-2 py-0.5 font-medium uppercase transition-colors ${
                language === lang
                  ? 'bg-indigo-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-2xl rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-6 shadow-2xl">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
              {t.onboarding.badge}
            </span>
            <h1 className="mt-3 text-xl font-semibold tracking-tight text-zinc-100">
              {t.onboarding.title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">{t.onboarding.subtitle}</p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t.onboarding.nameLabel} <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.onboarding.namePlaceholder}
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t.onboarding.nicheLabel}
                </label>
                <input
                  type="text"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder={t.onboarding.nichePlaceholder}
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.onboarding.bioLabel}
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t.onboarding.bioPlaceholder}
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t.onboarding.ageRangeLabel}
                </label>
                <input
                  type="text"
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value)}
                  placeholder={t.onboarding.ageRangePlaceholder}
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  {t.onboarding.filmingStyleLabel}
                </label>
                <input
                  type="text"
                  value={filmingStyle}
                  onChange={(e) => setFilmingStyle(e.target.value)}
                  placeholder={t.onboarding.filmingStylePlaceholder}
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                {t.onboarding.faceHairLabel}
              </label>
              <textarea
                rows={2}
                value={faceAndHair}
                onChange={(e) => setFaceAndHair(e.target.value)}
                placeholder={t.onboarding.faceHairPlaceholder}
                className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void loadSamplePersona()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/70 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  {t.onboarding.loadSampleButton}
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-200"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {t.onboarding.importBackupButton}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleImportFile(e)}
                  className="hidden"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {t.onboarding.createButton}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
