import { Database, Download, Folder, FolderDown, Globe, Loader2, Server } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import {
  downloadProjectSourceZip,
  downloadRawExportFile,
  fetchExportManifest,
  fetchRawExportBlob,
  type ExportFileEntry,
} from '../lib/api.ts';
import type { Language } from '../shared/types.ts';

interface DeliverablesPageProps {
  lang: Language;
}

type ExportFolderKey = 'src' | 'api' | 'supabase' | 'public' | 'database' | 'root';

const FOLDER_TABS: Array<{ key: ExportFolderKey; label: string }> = [
  { key: 'src', label: 'FOLDER 1: src/' },
  { key: 'api', label: 'FOLDER 2: api/' },
  { key: 'supabase', label: 'FOLDER 3: supabase/' },
  { key: 'public', label: 'FOLDER 4: public/' },
  { key: 'database', label: 'FOLDER 5: database/' },
  { key: 'root', label: 'FOLDER 6: Root files' },
];

export function DeliverablesPage({ lang }: DeliverablesPageProps) {
  const t = TRANSLATIONS[lang];
  const [downloading, setDownloading] = useState(false);
  const [downloadErr, setDownloadErr] = useState('');

  const [activeFolder, setActiveFolder] = useState<ExportFolderKey>('src');
  const [manifestFiles, setManifestFiles] = useState<ExportFileEntry[]>([]);
  const [loadingManifest, setLoadingManifest] = useState(true);
  const [busyFile, setBusyFile] = useState<string | null>(null);
  const [batchProgress, setBatchProgress] = useState<string>('');
  const [folderStatus, setFolderStatus] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    setLoadingManifest(true);
    setFolderStatus('');
    fetchExportManifest(activeFolder)
      .then((files) => {
        if (!cancelled) setManifestFiles(files);
      })
      .catch((err) => {
        if (!cancelled) setFolderStatus((err as Error).message || 'Ro‘yxatni yuklashda xatolik');
      })
      .finally(() => {
        if (!cancelled) setLoadingManifest(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeFolder]);

  const groupedFiles = useMemo(() => {
    const groups = new Map<string, ExportFileEntry[]>();
    for (const file of manifestFiles) {
      const parts = file.path.split('/');
      const dir = parts.length > 1 ? `${parts.slice(0, -1).join('/')}/` : '/';
      const existing = groups.get(dir) ?? [];
      existing.push(file);
      groups.set(dir, existing);
    }
    return Array.from(groups.entries());
  }, [manifestFiles]);

  const handleZipDownload = async () => {
    setDownloadErr('');
    setDownloading(true);
    try {
      await downloadProjectSourceZip();
    } catch (err) {
      setDownloadErr((err as Error).message || 'ZIP yuklab olishda xatolik');
    } finally {
      setDownloading(false);
    }
  };

  const handleSingleFileDownload = async (file: ExportFileEntry) => {
    setFolderStatus('');
    setBusyFile(file.path);
    try {
      await downloadRawExportFile(file.path, file.name);
    } catch (err) {
      setFolderStatus((err as Error).message || 'Faylni yuklab olishda xatolik');
    } finally {
      setBusyFile(null);
    }
  };

  const handleDownloadAllSequentially = async () => {
    if (manifestFiles.length === 0) return;
    setFolderStatus('');
    for (let i = 0; i < manifestFiles.length; i++) {
      const file = manifestFiles[i];
      setBatchProgress(`${i + 1} / ${manifestFiles.length}: ${file.path}`);
      try {
        await downloadRawExportFile(file.path, file.name);
      } catch (err) {
        setFolderStatus((err as Error).message || `Xatolik: ${file.path}`);
        break;
      }
      await new Promise((r) => setTimeout(r, 220));
    }
    setBatchProgress('');
  };

  const handleSaveDirectoryDirect = async () => {
    setFolderStatus('');
    const picker = (window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
    }).showDirectoryPicker;

    if (!picker) {
      setFolderStatus(
        'Brauzer to‘g‘ridan-to‘g‘ri papka saqlashni qo‘llamaydi. Pastdagi "Barcha fayllarni yuklab olish" yoki har bir fayl tugmasidan foydalaning.'
      );
      return;
    }

    try {
      const rootHandle = await picker({ mode: 'readwrite' });
      for (let i = 0; i < manifestFiles.length; i++) {
        const entry = manifestFiles[i];
        setBatchProgress(`${i + 1} / ${manifestFiles.length}: ${entry.path}`);
        const segments = entry.path.split('/');
        let currentDir = rootHandle;
        for (let s = 0; s < segments.length - 1; s++) {
          currentDir = await currentDir.getDirectoryHandle(segments[s], { create: true });
        }
        const fileHandle = await currentDir.getFileHandle(segments[segments.length - 1], {
          create: true,
        });
        const writable = await fileHandle.createWritable();
        const blob = await fetchRawExportBlob(entry.path);
        await writable.write(blob);
        await writable.close();
      }
      setBatchProgress('');
      setFolderStatus(`Muvaffaqiyatli saqlandi: ${manifestFiles.length} ta fayl tanlangan papkaga yozildi.`);
    } catch (err) {
      setBatchProgress('');
      const msg = (err as Error)?.message || '';
      if (msg.toLowerCase().includes('abort')) {
        return;
      }
      setFolderStatus(
        'Iframe ichida papka tanlash cheklangan bo‘lishi mumkin. Bu sahifani yangi tabda ochib urinib ko‘ring yoki pastdagi fayl yuklash tugmalaridan foydalaning.'
      );
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${bytes} B`;
  };

  return (
    <main className="mx-auto max-w-[1120px] px-6 py-12">
      <div className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold text-[#111113] sm:text-4xl">
          IMPERIYA TRAVEL.UZ — {t.footer.setupGuide}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#55555D]">
          Papkalar va asl manba fayllarni ZIPsiz alohida yuklab olish, PostgreSQL/Supabase sxemasi, GitHub + Vercel joylashtirish va Google Search Console qo‘llanmasi.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={downloading}
            onClick={handleZipDownload}
            className="inline-flex items-center gap-2 rounded-lg border border-black/15 bg-white px-4 py-3 text-xs font-semibold text-[#111113] transition-colors hover:border-[#C8A45D]"
          >
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            <span>IMPERIYA-TRAVEL-FINAL.zip</span>
          </button>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-black/15 bg-white px-4 py-3 text-xs font-semibold text-[#111113]"
          >
            /sitemap.xml
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-black/15 bg-white px-4 py-3 text-xs font-semibold text-[#111113]"
          >
            /robots.txt
          </a>
        </div>
        {downloadErr && (
          <p role="alert" className="mt-3 text-xs text-red-700">
            {downloadErr}
          </p>
        )}
      </div>

      {/* Folder-by-Folder Raw File Exporter (No ZIP) */}
      <section className="mt-10 rounded-xl border border-black/10 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-black/10 pb-5 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#111113]">
              Real Fayllar Eksporti (ZIPsiz · Papka bo‘yicha)
            </h2>
            <p className="mt-1 text-xs text-[#55555D]">
              Har bir asl faylni alohida yuklab oling yoki to‘g‘ridan-to‘g‘ri kompyuteringizdagi papkaga saqlang.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveDirectoryDirect}
              disabled={loadingManifest || Boolean(batchProgress) || manifestFiles.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0A0A0B] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
            >
              <FolderDown className="h-4 w-4" />
              <span>Papkaga to‘g‘ridan-to‘g‘ri saqlash</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadAllSequentially}
              disabled={loadingManifest || Boolean(batchProgress) || manifestFiles.length === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C8A45D] bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#111113] transition-colors hover:bg-[#C8A45D]/15 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>Barcha fayllarni yuklab olish ({manifestFiles.length})</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-b border-black/10 pb-4">
          {FOLDER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFolder(tab.key)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeFolder === tab.key
                  ? 'bg-[#111113] text-white'
                  : 'border border-black/10 bg-[#FAF9F6] text-[#111113] hover:border-[#C8A45D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {batchProgress && (
          <p className="mt-3 font-mono text-xs text-[#9D7B38]">
            Yuklanmoqda: {batchProgress}
          </p>
        )}
        {folderStatus && (
          <p role="status" className="mt-3 rounded-lg border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#111113]">
            {folderStatus}
          </p>
        )}

        {loadingManifest ? (
          <div className="py-10 text-center text-xs text-[#55555D]">Fayllar ro‘yxati yuklanmoqda...</div>
        ) : (
          <div className="mt-5 space-y-5">
            {groupedFiles.map(([dirName, files]) => (
              <div key={dirName} className="rounded-lg border border-black/10 bg-[#FAF9F6] p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#111113]">
                  <Folder className="h-4 w-4 text-[#9D7B38]" />
                  <span className="font-mono">{dirName}</span>
                  <span className="text-[#6E6E77]">({files.length})</span>
                </div>
                <div className="divide-y divide-black/10 rounded-md border border-black/10 bg-white">
                  {files.map((file) => (
                    <div
                      key={file.path}
                      className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block truncate font-mono font-medium text-[#111113]">
                          {file.path}
                        </span>
                        <span className="text-[11px] text-[#6E6E77]">{formatBytes(file.size)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyFile === file.path}
                          onClick={() => handleSingleFileDownload(file)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#111113] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#C8A45D] hover:text-[#111113] disabled:opacity-50"
                        >
                          {busyFile === file.path ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Download className="h-3 w-3" />
                          )}
                          <span>Yuklab olish</span>
                        </button>
                        <a
                          href={`/api/export-file?path=${encodeURIComponent(file.path)}`}
                          download={file.name}
                          className="rounded-md border border-black/15 px-2.5 py-1.5 text-[11px] font-medium text-[#111113] hover:border-[#C8A45D]"
                        >
                          Havola
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
        <section className="rounded-xl border border-black/10 bg-white p-6">
          <Database className="h-6 w-6 text-[#9D7B38]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[#111113]">
            1. Database & Image Storage
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#55555D]">
            Mahalliy preview muhiti <code className="font-mono">node:sqlite</code> (<code className="font-mono">data/imperiya.db</code>) va <code className="font-mono">public/uploads/</code> bilan ishlaydi. Supabase uchun <code className="font-mono">supabase/migrations/001_initial_schema.sql</code>–<code className="font-mono">005_admin_passcode_config.sql</code> va <code className="font-mono">supabase/seed.sql</code> ni ishga tushiring, hamda <code className="font-mono">images</code> Storage bucket’ini tekshiring.
          </p>
        </section>

        <section className="rounded-xl border border-black/10 bg-white p-6">
          <Server className="h-6 w-6 text-[#9D7B38]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[#111113]">
            2. Admin Auth & Vercel Setup
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#55555D]">
            <code className="font-mono">/admin</code> sahifasi emailsiz parol (<code className="font-mono">ADMIN_PASSCODE</code> yoki birinchi kirishda o‘rnatiladigan <code className="font-mono">scrypt</code> parol) bilan ishlaydi. Production uchun Vercel muhit o‘zgaruvchilariga Supabase kalitlarini kiriting.
          </p>
        </section>

        <section className="rounded-xl border border-black/10 bg-white p-6">
          <Globe className="h-6 w-6 text-[#9D7B38]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[#111113]">
            3. Google Search Console & SEO
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#55555D]">
            <code className="font-mono">/sitemap.xml</code> barcha mavjud tur sahifalarini avtomatik ro‘yxatga oladi. Domenni Google Search Console’da DNS TXT orqali tasdiqlab, Sitemaps bo‘limiga <code className="font-mono">/sitemap.xml</code> yuboring.
          </p>
        </section>
      </div>
    </main>
  );
}
