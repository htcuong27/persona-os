import { useState } from 'react';
import { ChevronDown, ChevronUp, Dna, Loader2, Sparkles } from 'lucide-react';
import { saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { IdentityDNA } from '../../types/models';
import { ImageUploader } from '../common/ImageUploader';

const DNA_FIELDS: Array<{ key: keyof IdentityDNA; multiline?: boolean }> = [
  { key: 'ageRange' },
  { key: 'faceAndHair', multiline: true },
  { key: 'bodyAndBuild' },
  { key: 'voiceAndPacing' },
  { key: 'personality', multiline: true },
  { key: 'catchphrases' },
  { key: 'filmingStyle', multiline: true },
];

export function IdentityDnaForm() {
  const persona = usePersonaStore(selectActivePersona);
  const updatePersona = usePersonaStore((s) => s.updatePersona);
  const updateIdentity = usePersonaStore((s) => s.updateIdentity);
  const autoDescribeVaultImage = usePersonaStore((s) => s.autoDescribeVaultImage);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [isUploading, setIsUploading] = useState(false);
  const [isDnaExpanded, setIsDnaExpanded] = useState(false);
  const [lastAvatarFile, setLastAvatarFile] = useState<File | null>(null);
  const [isExtractingDna, setIsExtractingDna] = useState(false);

  if (!persona) return null;

  const handleSelectAvatar = async (file: File) => {
    setLastAvatarFile(file);
    setIsUploading(true);
    try {
      const record = await saveMediaFile(persona.id, file);
      await updatePersona({ avatarMediaId: record.id });
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.inspector.uploadFailed, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAiFillFromAvatar = async () => {
    if (!lastAvatarFile) return;
    setIsExtractingDna(true);
    try {
      const res = await autoDescribeVaultImage(lastAvatarFile, 'character-sheet');
      const patch: Partial<IdentityDNA> = {};
      if (res.promptDescription.trim()) {
        patch.faceAndHair = res.promptDescription.trim();
      }
      if (!persona.identity.filmingStyle.trim()) {
        patch.filmingStyle = 'natural handheld smartphone vlog, soft natural window light';
      }
      await updateIdentity(patch);
      setIsDnaExpanded(true);
      addToast(t.persona.aiFillFromAvatarSuccess, 'success');
    } finally {
      setIsExtractingDna(false);
    }
  };

  const dnaSummary = [
    persona.identity.ageRange,
    persona.identity.faceAndHair,
    persona.identity.filmingStyle,
  ]
    .filter((s) => s.trim().length > 0)
    .join(' · ');

  return (
    <section className="flex w-full shrink-0 flex-col border-b border-zinc-800/80 bg-zinc-900/40 lg:w-96 lg:overflow-y-auto lg:border-r lg:border-b-0">
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dna className="h-4 w-4 text-cyan-400" />
            <h2 className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">
              {t.persona.profileHeading}
            </h2>
          </div>
          {isUploading && (
            <span className="text-[11px] text-zinc-400">{t.inspector.compressingImage}</span>
          )}
        </div>

        <ImageUploader
          label={t.persona.avatarLabel}
          existingMediaId={persona.avatarMediaId}
          pendingFile={null}
          removedExisting={false}
          aspectClassName="aspect-video"
          onSelectFile={(file) => void handleSelectAvatar(file)}
          onClear={() => {
            setLastAvatarFile(null);
            void updatePersona({ avatarMediaId: undefined });
          }}
        />

        {lastAvatarFile && (
          <button
            type="button"
            disabled={isExtractingDna}
            onClick={() => void handleAiFillFromAvatar()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/12 px-3 py-1.5 text-[11px] font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20 disabled:opacity-50"
          >
            {isExtractingDna ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {isExtractingDna
              ? t.persona.aiFillFromAvatarLoading
              : t.persona.aiFillFromAvatarButton}
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              {t.persona.nameLabel}
            </label>
            <input
              type="text"
              value={persona.name}
              onChange={(e) => void updatePersona({ name: e.target.value })}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              {t.persona.nicheLabel}
            </label>
            <input
              type="text"
              value={persona.niche}
              onChange={(e) => void updatePersona({ niche: e.target.value })}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            {t.persona.bioLabel}
          </label>
          <textarea
            rows={2}
            value={persona.bio}
            onChange={(e) => void updatePersona({ bio: e.target.value })}
            className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs leading-relaxed text-zinc-100 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="rounded-md border border-cyan-500/25 bg-cyan-500/8 px-3 py-2 text-[11px] text-cyan-300">
          <div className="flex items-center gap-1.5 font-medium">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>{t.persona.defaultSheetSummary(persona.defaultCharacterSheetIds.length)}</span>
          </div>
        </div>

        <div className="border-t border-zinc-800/80 pt-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">
              {t.persona.identityHeading}
            </h3>
            <button
              type="button"
              onClick={() => setIsDnaExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] font-medium text-cyan-300 transition-colors hover:border-cyan-500/50"
            >
              {isDnaExpanded ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  {t.persona.collapseDnaButton}
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  {t.persona.expandDnaButton}
                </>
              )}
            </button>
          </div>

          {!isDnaExpanded ? (
            <p className="mt-2 line-clamp-3 rounded-md border border-zinc-800/80 bg-zinc-950/60 px-2.5 py-2 text-[11px] leading-relaxed text-zinc-400">
              {dnaSummary || t.persona.dnaSummaryEmpty}
            </p>
          ) : (
            <>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                {t.persona.identitySubtitle}
              </p>

              <div className="mt-3 space-y-3">
                {DNA_FIELDS.map(({ key, multiline }) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                      {t.persona[key]}
                    </label>
                    {multiline ? (
                      <textarea
                        rows={2}
                        value={persona.identity[key]}
                        onChange={(e) => void updateIdentity({ [key]: e.target.value })}
                        placeholder={t.persona.placeholders[key]}
                        className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                      />
                    ) : (
                      <input
                        type="text"
                        value={persona.identity[key]}
                        onChange={(e) => void updateIdentity({ [key]: e.target.value })}
                        placeholder={t.persona.placeholders[key]}
                        className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-cyan-500 focus:outline-none"
                      />
                    )}
                    {key === 'filmingStyle' && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className="text-[10px] text-zinc-500">
                          {t.persona.filmingStylePresetsLabel}
                        </span>
                        {t.persona.filmingStylePresets.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => void updateIdentity({ filmingStyle: preset })}
                            className={`rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                              persona.identity.filmingStyle === preset
                                ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
