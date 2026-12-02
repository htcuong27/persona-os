import { memo } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { useMediaUrl } from '../../hooks/useMediaUrl';

interface MediaImageProps {
  mediaId?: string;
  alt: string;
  className?: string;
  placeholderClassName?: string;
  iconClassName?: string;
}

export const MediaImage = memo(function MediaImage({
  mediaId,
  alt,
  className = 'h-full w-full object-contain',
  placeholderClassName = 'flex h-full w-full items-center justify-center bg-zinc-900 text-zinc-600',
  iconClassName = 'h-4 w-4',
}: MediaImageProps) {
  const { url, isLoading } = useMediaUrl(mediaId);

  if (!mediaId || (!url && !isLoading)) {
    return (
      <div className={placeholderClassName} aria-label={alt}>
        <ImageIcon className={iconClassName} />
      </div>
    );
  }

  if (isLoading || !url) {
    return <div className={`animate-pulse bg-zinc-800/70 ${placeholderClassName}`} />;
  }

  return <img src={url} alt={alt} className={className} loading="lazy" decoding="async" />;
});
