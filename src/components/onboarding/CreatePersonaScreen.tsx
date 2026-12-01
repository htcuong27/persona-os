import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, Sparkles, Upload, UserPlus, Zap } from 'lucide-react';
import { EMPTY_IDENTITY_DNA } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';

export function CreatePersonaScreen() {
  const createPersona = usePersonaStore((s) => s.createPersona);
  const createPersonaFromGenesis = usePersonaStore((s) => s.createPersonaFromGenesis);
  const isGenesisGenerating = usePersonaStore((s) => s.isGenesisGenerating);
  const loadSamplePersona = usePersonaStore((s) => s.loadSamplePersona);
  const importPersonaPayload = usePersonaStore((s) => s.importPersonaPayload);
  const addToast = usePersonaStore((s) => s.addToast);
  const isLoading = usePersonaStore((s) => s.isLoading);
  const { t, language, setLanguage } = useTranslation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [setupMode, setSetupMode] = useState<'genesis' | 'manual'>('genesis');
  const [genesisPrompt, setGenesisPrompt] = useState('');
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
      const { parseAndPreparePersonaImport } = await import('../../utils/exportImport');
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
          teamMembers: bundle.teamMembers,
          automationConfig: bundle.automationConfig,
          automationRules: bundle.automationRules,
          webhookBridge: bundle.webhookBridge,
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
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan-500 text-xs font-bold text-zinc-950">
            P
          </span>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">Persona OS</span>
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
                  ? 'bg-cyan-500 font-semibold text-zinc-950'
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
              {t.onboarding.badge}
            </span>
            <h1 className="mt-3 text-xl font-semibold tracking-tight text-zinc-100">
              {t.onboarding.title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">{t.onboarding.subtitle}</p>
          </div>

          <div className="mb-5 inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSetupMode('genesis')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                setupMode === 'genesis'
                  ? 'bg-cyan-500 font-semibold text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              {t.automation.inline.genesisTab}
            </button>
            <button
              type="button"
              onClick={() => setSetupMode('manual')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                setupMode === 'manual'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {t.automation.inline.manualTab}
            </button>
          </div>

          {setupMode === 'genesis' && (
            <div className="mb-6 space-y-3 rounded-xl border border-cyan-500/30 bg-cyan-500/8 p-4">
              <div>
                <h2 className="text-sm font-semibold text-cyan-200">
                  {t.automation.inline.genesisTitle}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">{t.automation.inline.genesisDesc}</p>
              </div>
              <textarea
                rows={3}
                value={genesisPrompt}
                onChange={(e) => setGenesisPrompt(e.target.value)}
                placeholder={t.automation.inline.genesisPlaceholder}
                className="w-full resize-none rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={isGenesisGenerating || !genesisPrompt.trim()}
                onClick={() => void createPersonaFromGenesis(genesisPrompt, true)}
                className="inline-flex items-center gap-2 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:opacity-50"
              >
                {isGenesisGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Zap className="h-3.5 w-3.5" />
                )}
                {isGenesisGenerating
                  ? t.automation.inline.genesisGenerating
                  : t.automation.inline.genesisButton}
              </button>
            </div>
          )}

          {setupMode === 'manual' && (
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
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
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
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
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
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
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
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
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
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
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
                  className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              {error && <p className="text-xs text-red-400">{error}</p>}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-400"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {t.onboarding.createButton}
                </button>
              </div>
            </form>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-4">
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
        </div>
      </main>
    </div>
  );
}
