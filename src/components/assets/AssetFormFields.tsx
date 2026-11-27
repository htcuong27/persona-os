import { ASSET_TYPE_OPTIONS } from '../../constants/cinematography';
import { useTranslation } from '../../hooks/useTranslation';
import type { AssetType } from '../../types/models';
import { ImageUploader } from '../common/ImageUploader';

interface AssetFormFieldsProps {
  type: AssetType;
  name: string;
  promptDescription: string;
  notes: string;
  existingMediaId?: string;
  pendingFile: File | null;
  removedExisting: boolean;
  error: string | null;
  onChangeType: (type: AssetType) => void;
  onChangeName: (name: string) => void;
  onChangePromptDescription: (value: string) => void;
  onChangeNotes: (value: string) => void;
  onSelectFile: (file: File) => void;
  onClearFile: () => void;
}

export function AssetFormFields({
  type,
  name,
  promptDescription,
  notes,
  existingMediaId,
  pendingFile,
  removedExisting,
  error,
  onChangeType,
  onChangeName,
  onChangePromptDescription,
  onChangeNotes,
  onSelectFile,
  onClearFile,
}: AssetFormFieldsProps) {
  const { t } = useTranslation();

  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
      <div className="grid grid-cols-3 gap-2">
        {ASSET_TYPE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChangeType(opt.value)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              type === opt.value
                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-200'
                : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            {t.assets.typeLabels[opt.value]}
          </button>
        ))}
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-300">
          {t.assets.nameLabel} <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          placeholder={t.assets.namePlaceholder}
          className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          required
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-300">
          {t.assets.promptDescLabel} <span className="text-red-400">*</span>
        </label>
        <textarea
          rows={4}
          value={promptDescription}
          onChange={(e) => onChangePromptDescription(e.target.value)}
          placeholder={t.assets.promptDescPlaceholder}
          className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs leading-relaxed text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          required
        />
      </div>

      <ImageUploader
        existingMediaId={existingMediaId}
        pendingFile={pendingFile}
        removedExisting={removedExisting}
        onSelectFile={onSelectFile}
        onClear={onClearFile}
      />

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-300">
          {t.assets.notesLabel} <span className="text-zinc-500">{t.assets.notesHint}</span>
        </label>
        <input
          type="text"
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder={t.assets.notesPlaceholder}
          className="w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
