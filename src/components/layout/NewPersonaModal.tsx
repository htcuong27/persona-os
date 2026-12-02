import { useId, useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { EMPTY_IDENTITY_DNA } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { usePersonaStore } from '../../store/usePersonaStore';
import { Button, FormField, Input, Modal, Textarea } from '../ui';

interface NewPersonaModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewPersonaModal({ open, onClose }: NewPersonaModalProps) {
  const createPersona = usePersonaStore((s) => s.createPersona);
  const { t } = useTranslation();
  const formId = useId();

  const [name, setName] = useState('');
  const [niche, setNiche] = useState('');
  const [bio, setBio] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [faceAndHair, setFaceAndHair] = useState('');
  const [filmingStyle, setFilmingStyle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setNiche('');
    setBio('');
    setAgeRange('');
    setFaceAndHair('');
    setFilmingStyle('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.onboarding.validationNameRequired);
      return;
    }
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
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="md"
      title={t.multiPersona.createModalTitle}
      icon={<UserPlus className="h-4 w-4 text-cyan-400" />}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>
            {t.common.cancel}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            leftIcon={<UserPlus className="h-3.5 w-3.5" />}
          >
            {t.onboarding.createButton}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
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
              autoFocus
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
      </form>
    </Modal>
  );
}
