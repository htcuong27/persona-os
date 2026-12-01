import { useRef, useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Dna,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { getMediaRecord, saveMediaFile } from '../../db/mediaService';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import type { IdentityDNA } from '../../types/models';
import { ImageLightbox } from '../common/ImageLightbox';
import { ImageUploader } from '../common/ImageUploader';
import { MediaImage } from '../common/MediaImage';

const DNA_FIELDS: Array<{ key: keyof IdentityDNA; multiline?: boolean }> = [
  { key: 'ageRange' },
  { key: 'faceAndHair', multiline: true },
  { key: 'bodyAndBuild' },
  { key: 'voiceAndPacing' },
  { key: 'personality', multiline: true },
  { key: 'catchphrases' },
  { key: 'filmingStyle', multiline: true },
];

function inferProfilePatchFromQuickPrompt(prompt: string): {
  bio: string;
  niche?: string;
  identity: Partial<IdentityDNA>;
} {
  const clean = prompt.trim();
  const lower = clean.toLowerCase();
  const identity: Partial<IdentityDNA> = {};

  const ageMatch = clean.match(/\b(\d{2})\s*(?:t|tuổi|yo|y\/o|year)/i);
  const isFemale = /(nữ|gái|cô gái|woman|female|girl)/i.test(clean);
  const isMale = /(nam|chàng trai|man|male|boy)/i.test(clean);
  if (ageMatch || isFemale || isMale) {
    const agePart = ageMatch ? `${ageMatch[1]}-year-old ` : '';
    const genderPart = isFemale ? 'woman' : isMale ? 'man' : 'creator';
    identity.ageRange = `${agePart}${genderPart}`.trim();
  }

  let niche: string | undefined;
  if (/(cafe|cà phê|ẩm thực|ăn uống|coffee|food)/i.test(lower)) {
    niche = 'Coffee & Food';
  } else if (/(chạy bộ|gym|fitness|thể thao|workout)/i.test(lower)) {
    niche = 'Fitness & Running';
  } else if (/(thời trang|outfit|fashion|style)/i.test(lower)) {
    niche = 'Fashion';
  } else if (/(du lịch|travel|phượt|trip)/i.test(lower)) {
    niche = 'Travel';
  } else {
    niche = 'Lifestyle';
  }

  if (/(hài hước|vui tính|năng động|witty|energetic|fun)/i.test(lower)) {
    identity.personality = 'Energetic, witty, relatable storyteller';
    identity.voiceAndPacing = 'Upbeat conversational tone, punchy pacing';
  } else if (/(tối giản|nhẹ nhàng|chill|calm|minimalist)/i.test(lower)) {
    identity.personality = 'Calm, grounded minimalist lifestyle creator';
    identity.voiceAndPacing = 'Soft warm voice, relaxed natural pacing';
  } else {
    identity.personality = clean;
  }

  identity.filmingStyle = 'Handheld 9:16 POV vlog, natural daylight';

  return {
    bio: clean,
    niche,
    identity,
  };
}

export function IdentityDnaForm() {
  const persona = usePersonaStore(selectActivePersona);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const updatePersona = usePersonaStore((s) => s.updatePersona);
  const updateIdentity = usePersonaStore((s) => s.updateIdentity);
  const autoDescribeVaultImage = usePersonaStore((s) => s.autoDescribeVaultImage);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDnaExpanded, setIsDnaExpanded] = useState(false);
  const [isExtractingDna, setIsExtractingDna] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');
  const [isApplyingPrompt, setIsApplyingPrompt] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const profileSectionRef = useRef<HTMLElement | null>(null);

  if (!persona) return null;

  const defaultSheetItem = vaultItems.find(
    (item) =>
      persona.defaultCharacterSheetIds.includes(item.id) && Boolean(item.referenceImageId),
  );
  const anySheetItem = vaultItems.find(
    (item) => item.type === 'character-sheet' && Boolean(item.referenceImageId),
  );
  const bestImageMediaId =
    persona.avatarMediaId ?? defaultSheetItem?.referenceImageId ?? anySheetItem?.referenceImageId;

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

  const handleAiFillFromStoredImage = async () => {
    if (!bestImageMediaId) {
      addToast(t.persona.aiSyncFromImagesNoImage, 'info');
      return;
    }
    setIsExtractingDna(true);
    try {
      const media = await getMediaRecord(bestImageMediaId);
      if (!media) {
        addToast(t.persona.aiSyncFromImagesNoImage, 'info');
        return;
      }
      const file = new File([media.blob], media.fileName || 'persona.webp', {
        type: media.mimeType || 'image/webp',
      });
      const res = await autoDescribeVaultImage(file, 'character-sheet');
      const patch: Partial<IdentityDNA> = {};
      if (res.promptDescription.trim()) {
        patch.faceAndHair = res.promptDescription.trim();
      }
      if (!persona.identity.filmingStyle.trim()) {
        patch.filmingStyle = 'natural handheld smartphone vlog, soft natural window light';
      }
      await updateIdentity(patch);
      addToast(t.persona.aiFillFromAvatarSuccess, 'success');
    } finally {
      setIsExtractingDna(false);
    }
  };

  const handleQuickPromptSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    setIsApplyingPrompt(true);
    try {
      const inferred = inferProfilePatchFromQuickPrompt(quickPrompt);
      await updatePersona({
        bio: inferred.bio,
        ...(inferred.niche && !persona.niche.trim() ? { niche: inferred.niche } : {}),
      });
      await updateIdentity(inferred.identity);
      setQuickPrompt('');
      addToast(t.persona.quickPromptSuccess, 'success');
    } finally {
      setIsApplyingPrompt(false);
    }
  };

  const dnaSummary = [
    persona.identity.ageRange,
    persona.identity.faceAndHair,
    persona.identity.filmingStyle,
  ]
    .filter((s) => s.trim().length > 0)
    .join(' · ');

  if (isCollapsed) {
    return (
      <aside className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-900/40 px-3 py-2 lg:w-14 lg:flex-col lg:justify-start lg:border-r lg:border-b-0 lg:px-2 lg:py-3">
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          title={t.persona.expandProfileToggle}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-300"
        >
          <ChevronRight className="h-4 w-4" />
          <span className="text-xs font-medium lg:hidden">{persona.name}</span>
        </button>

        {bestImageMediaId && (
          <button
            type="button"
            onClick={() => setAvatarLightboxOpen(true)}
            title={persona.name}
            className="hidden h-9 w-9 overflow-hidden rounded-full border border-zinc-700 hover:border-cyan-400 lg:block"
          >
            <MediaImage
              mediaId={bestImageMediaId}
              alt={persona.name}
              className="h-full w-full object-cover"
            />
          </button>
        )}

        <ImageLightbox
          open={avatarLightboxOpen}
          mediaId={bestImageMediaId}
          alt={persona.name}
          onClose={() => setAvatarLightboxOpen(false)}
        />
      </aside>
    );
  }

  return (
    <section
      ref={profileSectionRef}
      tabIndex={-1}
      className="flex w-full shrink-0 flex-col border-b border-zinc-800/80 bg-zinc-900/40 focus:outline-none focus-within:ring-1 focus-within:ring-inset focus-within:ring-cyan-500/30 lg:w-80 lg:overflow-y-auto lg:border-r lg:border-b-0"
    >
      <div className="space-y-3.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Dna className="h-4 w-4 text-cyan-400" />
            <h2 className="text-xs font-semibold tracking-wider text-zinc-200 uppercase">
              {t.persona.profileHeading}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {isUploading && (
              <span className="text-[10px] text-zinc-400">{t.inspector.compressingImage}</span>
            )}
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              title={t.persona.compactProfileToggle}
              className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </div>

        <ImageUploader
          label={t.persona.avatarLabel}
          existingMediaId={persona.avatarMediaId}
          pendingFile={null}
          removedExisting={false}
          aspectClassName="aspect-[16/10]"
          pasteFocusScopeRef={profileSectionRef}
          onSelectFile={(file) => void handleSelectAvatar(file)}
          onClear={() => void updatePersona({ avatarMediaId: undefined })}
        />

        {/* 1-click AI DNA extraction from Avatar or Character Sheet */}
        <button
          type="button"
          disabled={isExtractingDna}
          onClick={() => void handleAiFillFromStoredImage()}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/12 px-3 py-1.5 text-[11px] font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20 disabled:opacity-50"
        >
          {isExtractingDna ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {isExtractingDna ? t.persona.aiFillFromAvatarLoading : t.persona.aiSyncFromImagesButton}
        </button>

        {/* 1-line Quick Prompt to reduce manual typing */}
        <form onSubmit={(e) => void handleQuickPromptSubmit(e)} className="space-y-1.5">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder={t.persona.quickPromptPlaceholder}
              className="min-w-0 flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] text-zinc-100 placeholder-zinc-500 focus:border-cyan-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isApplyingPrompt || !quickPrompt.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-zinc-800 px-2.5 py-1.5 text-[11px] font-medium text-cyan-300 transition-colors hover:bg-zinc-700 disabled:opacity-45"
            >
              {isApplyingPrompt ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Wand2 className="h-3 w-3" />
              )}
              {isApplyingPrompt ? t.persona.quickPromptLoading : t.persona.quickPromptButton}
            </button>
          </div>
        </form>

        <div className="grid grid-cols-2 gap-2">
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

        {/* Quick Niche Chips */}
        <div className="flex flex-wrap gap-1">
          {t.persona.nichePresets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => void updatePersona({ niche: preset })}
              className={`rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                persona.niche === preset
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
              }`}
            >
              {preset}
            </button>
          ))}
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
            <div className="mt-3 space-y-3">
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
                  {key === 'personality' && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {t.persona.personalityPresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => void updateIdentity({ personality: preset })}
                          className={`rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                            persona.identity.personality === preset
                              ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                              : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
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
          )}
        </div>
      </div>

      <ImageLightbox
        open={avatarLightboxOpen}
        mediaId={bestImageMediaId}
        alt={persona.name}
        onClose={() => setAvatarLightboxOpen(false)}
      />
    </section>
  );
}
