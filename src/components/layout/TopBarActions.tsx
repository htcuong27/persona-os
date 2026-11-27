import { useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  Globe,
  LayoutGrid,
  List,
  Loader2,
  Printer,
  Upload,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useShotCraftStore } from '../../store/useShotCraftStore';
import type { Project } from '../../types/models';
import {
  exportProjectToJson,
  materializeImportedProject,
  parseAndValidateImportFile,
} from '../../utils/exportImport';

interface TopBarActionsProps {
  activeProject: Project | undefined;
}

export function TopBarActions({ activeProject }: TopBarActionsProps) {
  const viewMode = useShotCraftStore((s) => s.viewMode);
  const setViewMode = useShotCraftStore((s) => s.setViewMode);
  const importProjectPayload = useShotCraftStore((s) => s.importProjectPayload);
  const addToast = useShotCraftStore((s) => s.addToast);
  const { t, language, setLanguage } = useTranslation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleExport = async () => {
    if (!activeProject || isExporting) return;
    setIsExporting(true);
    try {
      const fileName = await exportProjectToJson(activeProject);
      addToast(t.topBar.exportedToast(fileName), 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.topBar.exportFailed, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsImporting(true);
    try {
      const validated = await parseAndValidateImportFile(file);
      const { project, mediaRecords } = await materializeImportedProject(validated);
      await importProjectPayload(project, mediaRecords);
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.topBar.importFailed, 'error');
    } finally {
      setIsImporting(false);
    }
  };

  const handlePrint = () => {
    if (!activeProject) return;
    window.print();
  };

  return (
    <div className="flex items-center gap-2">
      <div
        className="flex items-center rounded-md border border-zinc-800 bg-zinc-900 p-0.5"
        role="group"
        aria-label={t.topBar.languageAria}
      >
        <Globe className="mx-1.5 h-3.5 w-3.5 text-zinc-500" />
        <button
          type="button"
          onClick={() => void setLanguage('vi')}
          className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
            language === 'vi' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
          }`}
          title="Tiếng Việt"
          aria-label="Tiếng Việt"
        >
          VI
        </button>
        <button
          type="button"
          onClick={() => void setLanguage('en')}
          className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
            language === 'en' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
          }`}
          title="English"
          aria-label="English"
        >
          EN
        </button>
      </div>

      <div
        className="flex items-center rounded-md border border-zinc-800 bg-zinc-900 p-0.5"
        role="group"
        aria-label={t.topBar.viewModeAria}
      >
        <button
          type="button"
          onClick={() => setViewMode('grid')}
          className={`rounded px-2 py-1 text-xs transition-colors ${
            viewMode === 'grid' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
          }`}
          title={t.topBar.gridView}
          aria-label={t.topBar.gridView}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setViewMode('list')}
          className={`rounded px-2 py-1 text-xs transition-colors ${
            viewMode === 'list' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
          }`}
          title={t.topBar.listView}
          aria-label={t.topBar.listView}
        >
          <List className="h-3.5 w-3.5" />
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={(e) => void handleImportChange(e)}
        className="hidden"
      />

      <button
        type="button"
        disabled={isImporting}
        onClick={() => fileInputRef.current?.click()}
        title={t.topBar.importTitle}
        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50"
      >
        {isImporting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Upload className="h-3.5 w-3.5" />
        )}
        <span className="hidden lg:inline">{t.topBar.import}</span>
      </button>

      <button
        type="button"
        disabled={!activeProject || isExporting}
        onClick={() => void handleExport()}
        title={t.topBar.exportTitle}
        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50"
      >
        {isExporting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        <span className="hidden lg:inline">{t.topBar.export}</span>
      </button>

      <button
        type="button"
        disabled={!activeProject}
        onClick={handlePrint}
        title={t.topBar.printPdfTitle}
        className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25 disabled:opacity-50"
      >
        <Printer className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">{t.topBar.printPdf}</span>
      </button>
    </div>
  );
}
