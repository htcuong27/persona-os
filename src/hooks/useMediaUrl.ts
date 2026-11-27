import { useEffect, useState } from 'react';
import { getMediaRecord } from '../db/mediaService';

interface MediaCacheEntry {
  url: string | null;
  refCount: number;
  promise: Promise<string | null> | null;
}

const mediaUrlCache = new Map<string, MediaCacheEntry>();

function acquireMediaUrl(mediaId: string): Promise<string | null> {
  const existing = mediaUrlCache.get(mediaId);
  if (existing) {
    existing.refCount += 1;
    if (existing.url !== null || existing.promise === null) {
      return Promise.resolve(existing.url);
    }
    return existing.promise;
  }

  const entry: MediaCacheEntry = {
    url: null,
    refCount: 1,
    promise: null,
  };

  entry.promise = getMediaRecord(mediaId)
    .then((record) => {
      entry.promise = null;
      if (!record || entry.refCount <= 0) {
        if (entry.refCount <= 0) {
          mediaUrlCache.delete(mediaId);
        }
        return null;
      }
      entry.url = URL.createObjectURL(record.blob);
      return entry.url;
    })
    .catch(() => {
      entry.promise = null;
      if (entry.refCount <= 0) {
        mediaUrlCache.delete(mediaId);
      }
      return null;
    });

  mediaUrlCache.set(mediaId, entry);
  return entry.promise;
}

function releaseMediaUrl(mediaId: string): void {
  const entry = mediaUrlCache.get(mediaId);
  if (!entry) return;

  entry.refCount -= 1;
  if (entry.refCount <= 0) {
    if (entry.url) {
      URL.revokeObjectURL(entry.url);
      entry.url = null;
    }
    if (!entry.promise) {
      mediaUrlCache.delete(mediaId);
    }
  }
}

export function useMediaUrl(mediaId?: string): { url: string | null; isLoading: boolean } {
  const [url, setUrl] = useState<string | null>(() => {
    if (!mediaId) return null;
    return mediaUrlCache.get(mediaId)?.url ?? null;
  });
  const [isLoading, setIsLoading] = useState(() => {
    if (!mediaId) return false;
    return mediaUrlCache.get(mediaId)?.url == null;
  });

  useEffect(() => {
    if (!mediaId) {
      setUrl(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const cachedUrl = mediaUrlCache.get(mediaId)?.url ?? null;
    if (cachedUrl) {
      setUrl(cachedUrl);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    void acquireMediaUrl(mediaId).then((resolvedUrl) => {
      if (cancelled) return;
      setUrl(resolvedUrl);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
      releaseMediaUrl(mediaId);
    };
  }, [mediaId]);

  return { url, isLoading };
}
