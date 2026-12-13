import { ThemeToggle } from '../layout/ThemeToggle';
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { KeyRound, Sparkles, Upload, UserPlus, Zap } from 'lucide-react';
import { EMPTY_IDENTITY_DNA } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import {
  Button,
  FormField,
  Input,
  SegmentedControl,
  Textarea,
  type SegmentedOption,
} from '../ui';

type SetupMode = 'genesis' | 'manual';

export function CreatePersonaScreen() {
  const createPersona = usePersonaStore((s) => s.createPersona);
  const createPersonaFromGenesis = usePersonaStore((s) => s.createPersonaFromGenesis);
  const isGenesisGenerating = usePersonaStore((s) => s.isGenesisGenerating);
  const loadSamplePersona = usePersonaStore((s) => s.loadSamplePersona);
  const importPersonaPayload = usePersonaStore((s) => s.importPersonaPayload);
  const addToast = usePersonaStore((s) => s.addToast);
  const openSettingsModal = usePersonaStore((s) => s.openSettingsModal);
  const copilotProvider = usePersonaStore((s) => s.copilotSettings.provider);
  const isLoading = usePersonaStore((s) => s.isLoading);
  const { t, language, setLanguage } = useTranslation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const [setupMode, setSetupMode] = useState<SetupMode>('genesis');
  const [genesisPrompt, setGenesisPrompt] = useState('');
  const [name, setName] = useState('');
  const [niche, setNiche] = useState('');
  const [bio, setBio] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [faceAndHair, setFaceAndHair] = useState('');
  const [filmingStyle, setFilmingStyle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const langOptions = useMemo<SegmentedOption<'vi' | 'en'>[]>(
    () => [
      { value: 'vi', label: 'VI' },
      { value: 'en', label: 'EN' },
    ],
    [],
  );

  const setupModeOptions = useMemo<SegmentedOption<SetupMode>[]>(
    () => [
      {
        value: 'genesis',
        label: t.automation.inline.genesisTab,
        icon: <Zap className="h-3.5 w-3.5" />,
      },
      {
        value: 'manual',
        label: t.automation.inline.manualTab,
        icon: <UserPlus className="h-3.5 w-3.5" />,
      },
    ],
    [t.automation.inline.genesisTab, t.automation.inline.manualTab],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!name.trim()) {
      setError(t.onboarding.validationNameRequired);
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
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
    } finally {
      setIsSubmitting(false);
    }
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
    <div className="flex h-dvh overflow-y-auto w-full flex-col bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-zinc-800/80 bg-zinc-900 px-3 sm:px-6">
        <div className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="size-7" />
          <span className="hidden min-[460px]:inline text-sm font-semibold tracking-tight text-zinc-100">Persona OS</span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Button
            variant="outline"
            size="sm"
            onClick={() => openSettingsModal('ai-keys')}
            leftIcon={<KeyRound className="h-3.5 w-3.5 text-cyan-400" />}
            className="border-zinc-800 bg-zinc-900/80 text-zinc-200 hover:border-cyan-500/40 hover:text-cyan-200"
          >
            {t.onboarding.aiSettingsButton}
          </Button>
          <SegmentedControl
            size="xs"
            value={language}
            onChange={(lang) => void setLanguage(lang)}
            options={langOptions}
            ariaLabel={t.topBar.languageAria}
          />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="w-full min-w-0 max-w-xl rounded-2xl border border-zinc-800/90 bg-zinc-900/80 p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
              {t.onboarding.title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{t.onboarding.subtitle}</p>
          </div>

          <div className="mb-5">
            <SegmentedControl
              size="sm"
              fullWidth
              value={setupMode}
              onChange={setSetupMode}
              options={setupModeOptions}
            />
          </div>

          {setupMode === 'genesis' && (
            <div className="mb-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-cyan-200">
                    {t.automation.inline.genesisTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400">{t.automation.inline.genesisDesc}</p>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => openSettingsModal('ai-keys')}
                  leftIcon={<KeyRound className="h-3 w-3 text-cyan-400" />}
                  className="shrink-0 border border-cyan-500/25 bg-zinc-950/60 text-cyan-200 hover:border-cyan-400/50 hover:bg-cyan-500/10"
                >
                  {t.v3.copilot.providers[copilotProvider]}
                </Button>
              </div>
              <Textarea
                ref={promptRef}
                className="text-base sm:text-sm"
                aria-label={t.automation.inline.genesisTitle}
                rows={4}
                value={genesisPrompt}
                onChange={(e) => setGenesisPrompt(e.target.value)}
                placeholder={t.automation.inline.genesisPlaceholder}
              />
              {!genesisPrompt.trim() && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-zinc-400">{t.onboarding.examplesLabel}</span>
                  {t.onboarding.exampleLabels.map((label, index) => (
                    <Button key={label} variant="outline" size="sm" onClick={() => {
                      setGenesisPrompt(t.onboarding.examples[index]);
                      promptRef.current?.focus();
                    }}>{label}</Button>
                  ))}
                </div>
              )}
              <Button
                variant="primary"
                size="md"
                fullWidth
                loading={isGenesisGenerating}
                disabled={!genesisPrompt.trim()}
                onClick={() => void createPersonaFromGenesis(genesisPrompt, true)}
                leftIcon={<Zap className="h-3.5 w-3.5" />}
              >
                {isGenesisGenerating
                  ? t.automation.inline.genesisGenerating
                  : t.automation.inline.genesisButton}
              </Button>
            </div>
          )}

          {setupMode === 'manual' && (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <p className="text-sm text-zinc-400">{t.onboarding.manualHint}</p>
              <FormField label={t.onboarding.nameLabel} required error={error ?? undefined}>
                <Input
                  type="text"
                  size="md"
                  value={name}
                  invalid={Boolean(error)}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.onboarding.namePlaceholder}
                />
              </FormField>
              <details className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3.5 transition-colors open:border-zinc-700">
                <summary className="cursor-pointer select-none text-xs font-medium text-cyan-300 hover:text-cyan-200">
                  {t.onboarding.optionalDetails}
                </summary>
                <div className="mt-4 space-y-4">
                  <FormField label={t.onboarding.nicheLabel}>
                    <Input
                      type="text"
                      size="md"
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      placeholder={t.onboarding.nichePlaceholder}
                    />
                  </FormField>

                  <FormField label={t.onboarding.bioLabel}>
                    <Input
                      type="text"
                      size="md"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder={t.onboarding.bioPlaceholder}
                    />
                  </FormField>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField label={t.onboarding.ageRangeLabel}>
                      <Input
                        type="text"
                        size="md"
                        value={ageRange}
                        onChange={(e) => setAgeRange(e.target.value)}
                        placeholder={t.onboarding.ageRangePlaceholder}
                      />
                    </FormField>
                    <FormField label={t.onboarding.filmingStyleLabel}>
                      <Input
                        type="text"
                        size="md"
                        value={filmingStyle}
                        onChange={(e) => setFilmingStyle(e.target.value)}
                        placeholder={t.onboarding.filmingStylePlaceholder}
                      />
                    </FormField>
                  </div>

                  <FormField label={t.onboarding.faceHairLabel}>
                    <Textarea
                      rows={2}
                      value={faceAndHair}
                      onChange={(e) => setFaceAndHair(e.target.value)}
                      placeholder={t.onboarding.faceHairPlaceholder}
                    />
                  </FormField>

                </div>
              </details>
              <div className="flex justify-end">
                <Button
                  fullWidth
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={isSubmitting}
                  leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                >
                  {t.onboarding.createButton}
                </Button>
              </div>
            </form>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-4">
            <Button
              variant="secondary"
              size="md"
              disabled={isLoading}
              onClick={() => void loadSamplePersona()}
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-amber-400" />}
            >
              {t.onboarding.loadSampleButton}
            </Button>

            <Button
              variant="outline"
              size="md"
              onClick={() => fileInputRef.current?.click()}
              leftIcon={<Upload className="h-3.5 w-3.5" />}
              className="bg-zinc-900 text-zinc-400"
            >
              {t.onboarding.importBackupButton}
            </Button>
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
