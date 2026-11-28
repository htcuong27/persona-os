import { useState } from 'react';
import { Dna, Sparkles } from 'lucide-react';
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
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [isUploading, setIsUploading] = useState(false);

  if (!persona) return null;

  const handleSelectAvatar = async (file: File) => {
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

  return (
    <section className="flex w-full shrink-0 flex-col border-b border-zinc-800/80 bg-zinc-900/40 lg:w-96 lg:overflow-y-auto lg:border-r lg:border-b-0">
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dna className="h-4 w-4 text-indigo-400" />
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
          onClear={() => void updatePersona({ avatarMediaId: undefined })}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              {t.persona.nameLabel}
            </label>
            <input
              type="text"
              value={persona.name}
              onChange={(e) => void updatePersona({ name: e.target.value })}
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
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
            className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs leading-relaxed text-zinc-100 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="rounded-md border border-indigo-500/25 bg-indigo-500/8 px-3 py-2 text-[11px] text-indigo-300">
          <div className="flex items-center gap-1.5 font-medium">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>{t.persona.defaultSheetSummary(persona.defaultCharacterSheetIds.length)}</span>
          </div>
        </div>

        <div className="border-t border-zinc-800/80 pt-4">
          <h3 className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">
            {t.persona.identityHeading}
          </h3>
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
                    className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs leading-relaxed text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={persona.identity[key]}
                    onChange={(e) => void updateIdentity({ [key]: e.target.value })}
                    placeholder={t.persona.placeholders[key]}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
