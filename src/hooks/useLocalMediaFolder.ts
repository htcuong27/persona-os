import { useCallback, useEffect, useState } from 'react';
import {
  connectFallbackFiles,
  connectLocalMediaFolder,
  disconnectLocalMediaFolder,
  ensureFolderPermission,
  getConnectedFolderInfo,
  isDirectoryPickerSupported,
  listLocalFolderMedia,
  type LocalMediaFileEntry,
} from '../db/localFolderService';

export interface LocalMediaFolderState {
  isSupported: boolean;
  folderName: string | null;
  needsPermission: boolean;
  isFallback: boolean;
  isScanning: boolean;
  files: LocalMediaFileEntry[];
  connectDirectory: () => Promise<boolean>;
  connectFallback: (fileList: FileList) => Promise<void>;
  grantAndRefresh: () => Promise<void>;
  disconnect: () => Promise<void>;
}

export function useLocalMediaFolder(personaId: string | null): LocalMediaFolderState {
  const [folderName, setFolderName] = useState<string | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [files, setFiles] = useState<LocalMediaFileEntry[]>([]);

  const loadInfoAndFiles = useCallback(async (pid: string) => {
    setIsScanning(true);
    try {
      const info = await getConnectedFolderInfo(pid);
      if (!info) {
        setFolderName(null);
        setNeedsPermission(false);
        setIsFallback(false);
        setFiles([]);
        return;
      }

      setFolderName(info.folderName);
      setNeedsPermission(info.needsPermission);
      setIsFallback(info.isFallback);

      if (!info.needsPermission) {
        const scanned = await listLocalFolderMedia(pid);
        setFiles(scanned);
      } else {
        setFiles([]);
      }
    } finally {
      setIsScanning(false);
    }
  }, []);

  useEffect(() => {
    if (!personaId) {
      setFolderName(null);
      setNeedsPermission(false);
      setIsFallback(false);
      setFiles([]);
      return;
    }
    void loadInfoAndFiles(personaId);
  }, [personaId, loadInfoAndFiles]);

  const connectDirectory = useCallback(async (): Promise<boolean> => {
    if (!personaId) return false;
    try {
      const result = await connectLocalMediaFolder(personaId);
      if (!result) return false;
      await loadInfoAndFiles(personaId);
      return true;
    } catch {
      return false;
    }
  }, [personaId, loadInfoAndFiles]);

  const connectFallback = useCallback(
    async (fileList: FileList): Promise<void> => {
      if (!personaId || fileList.length === 0) return;
      connectFallbackFiles(personaId, fileList);
      await loadInfoAndFiles(personaId);
    },
    [personaId, loadInfoAndFiles],
  );

  const grantAndRefresh = useCallback(async (): Promise<void> => {
    if (!personaId) return;
    setIsScanning(true);
    try {
      const granted = await ensureFolderPermission(personaId);
      setNeedsPermission(!granted);
      if (granted) {
        const scanned = await listLocalFolderMedia(personaId);
        setFiles(scanned);
      }
    } finally {
      setIsScanning(false);
    }
  }, [personaId]);

  const disconnect = useCallback(async (): Promise<void> => {
    if (!personaId) return;
    await disconnectLocalMediaFolder(personaId);
    setFolderName(null);
    setNeedsPermission(false);
    setIsFallback(false);
    setFiles([]);
  }, [personaId]);

  return {
    isSupported: isDirectoryPickerSupported(),
    folderName,
    needsPermission,
    isFallback,
    isScanning,
    files,
    connectDirectory,
    connectFallback,
    grantAndRefresh,
    disconnect,
  };
}
