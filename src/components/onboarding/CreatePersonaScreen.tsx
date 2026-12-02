import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Sparkles, Upload, UserPlus, Zap } from 'lucide-react';
import { EMPTY_IDENTITY_DNA } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import {
  Badge,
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
  const isLoading = usePersonaStore((s) => s.isLoading);
  const { t, language, setLanguage } = useTranslation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [setupMode, setSetupMode] = useState<SetupMode>('genesis');
  const [genesisPrompt, setGenesisPrompt] = useState('');
  const [name, setName] = useState('');
  const [niche, setNiche] = useState('');
  const [bio, setBio] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [faceAndHair, setFaceAndHair] = useState('');
  const [filmingStyle, setFilmingStyle] = useState('');
  const [error, setError] = useState<string | null>(null);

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

        <SegmentedControl
          size="xs"
          value={language}
          onChange={(lang) => void setLanguage(lang)}
          options={langOptions}
          ariaLabel={t.topBar.languageAria}
        />
      </header>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-2xl rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-6 shadow-2xl">
          <div className="mb-6">
            <Badge variant="cyan" size="sm" pill>
              {t.onboarding.badge}
            </Badge>
            <h1 className="mt-3 text-xl font-semibold tracking-tight text-zinc-100">
              {t.onboarding.title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">{t.onboarding.subtitle}</p>
          </div>

          <div className="mb-5">
            <SegmentedControl
              size="sm"
              value={setupMode}
              onChange={setSetupMode}
              options={setupModeOptions}
            />
          </div>

          {setupMode === 'genesis' && (
            <div className="mb-6 space-y-3 rounded-xl border border-cyan-500/30 bg-cyan-500/8 p-4">
              <div>
                <h2 className="text-sm font-semibold text-cyan-200">
                  {t.automation.inline.genesisTitle}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">{t.automation.inline.genesisDesc}</p>
              </div>
              <Textarea
                rows={3}
                value={genesisPrompt}
                onChange={(e) => setGenesisPrompt(e.target.value)}
                placeholder={t.automation.inline.genesisPlaceholder}
              />
              <Button
                variant="primary"
                size="md"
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                <FormField label={t.onboarding.nicheLabel}>
                  <Input
                    type="text"
                    size="md"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    placeholder={t.onboarding.nichePlaceholder}
                  />
                </FormField>
              </div>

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

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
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
