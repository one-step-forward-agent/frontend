import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, type StorageItem, type StorageScope, type StorageTheme } from "../api/client";
import { FileDownload } from "./FileDownload";
import { Button, ConfirmButton, ErrorNote, Loading, useErrorToast } from "./ui";
import { useAsync } from "../lib/hooks";
import { errorText, formatSize } from "../lib/format";
import { Camera, File, Folder, FolderTree, Briefcase, Map, FileText } from "lucide-react";
import { tr } from "@/i18n";

const INPUT = "min-w-0 rounded-lg border border-gray-300 bg-white/80 px-2 py-1.5 dark:border-white/20 dark:bg-gray-900";
const THEMES = {
  folder: { icon: Folder, color: "text-sky-600 dark:text-sky-300", label: () => tr("Обычная", "Default") },
  photos: { icon: Camera, color: "text-pink-600 dark:text-pink-300", label: () => tr("Фото", "Photos") },
  work: { icon: Briefcase, color: "text-indigo-600 dark:text-indigo-300", label: () => tr("Работа", "Work") },
  travel: { icon: Map, color: "text-emerald-600 dark:text-emerald-300", label: () => tr("Поездки", "Travel") },
  documents: { icon: FileText, color: "text-orange-600 dark:text-orange-300", label: () => tr("Документы", "Documents") },
};

type Filter = "all" | "photos" | "personal" | "shared";

function LocalPreviews({ files }: { files: File[] }) {
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  useEffect(() => {
    const items = files.filter(file => /^image\/(jpeg|png|webp|gif)$/.test(file.type))
      .map(file => ({ file, url: URL.createObjectURL(file) }));
    setPreviews(items);
    return () => items.forEach(item => URL.revokeObjectURL(item.url));
  }, [files]);
  return <div className="flex flex-wrap gap-2">{previews.map(({ file, url }) =>
    <img key={url} src={url} alt={file.name} className="size-20 rounded-lg object-cover" />
  )}</div>;
}

export function SharedStorage({ scope, ownerId }: { scope: StorageScope; ownerId: number }) {
  const path = `/api/shared-storage/${scope}/${ownerId}`;
  const [folders, setFolders] = useState<StorageItem[]>([]);
  const current = folders.at(-1);
  const [name, setName] = useState("");
  const [theme, setTheme] = useState<StorageTheme>("folder");
  const [queued, setQueued] = useState<File[]>([]);
  const uploadInput = useRef<HTMLInputElement>(null);
  const [start, setStart] = useState("1");
  const [end, setEnd] = useState("24");
  const [range, setRange] = useState({ start: 1, end: 24 });
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState(false);
  const reportError = useErrorToast();
  const validRange = Number(start) > 0 && Number.isInteger(Number(start)) &&
    Number.isInteger(Number(end)) && Number(end) >= Number(start) &&
    Number(end) - Number(start) < 100 && Number(end) <= 2147483647;
  const validDates = !dateFrom || !dateTo || dateFrom <= dateTo;

  const result = useAsync(() => {
    const query = new URLSearchParams({ start: String(range.start), end: String(range.end), filter_by: filter });
    if (current) query.set("parent_id", String(current.id));
    if (validDates) {
      if (dateFrom) query.set("date_from", dateFrom);
      if (dateTo) query.set("date_to", dateTo);
    }
    return api.sharedStorage.list(path, query);
  }, [path, current?.id, range, filter, dateFrom, dateTo]);
  const imageUrl = (id: number) => `${path}/files/${id}?preview=true`;

  async function change(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      reportError(errorText(error));
    } finally {
      result.reload();
      setBusy(false);
    }
  }

  function openFolder(depth: number, folder?: StorageItem) {
    setFolders([...folders.slice(0, depth), ...(folder ? [folder] : [])]);
    setQueued([]);
    if (uploadInput.current) uploadInput.current.value = "";
    setRange({ start: 1, end: 24 });
    setStart("1");
    setEnd("24");
  }

  function uploadFiles(event: FormEvent) {
    event.preventDefault();
    void change(async () => {
      for (const file of queued) {
        await api.sharedStorage.upload(path, file, current?.id);
        setQueued(items => items.filter(item => item !== file));
      }
      if (uploadInput.current) uploadInput.current.value = "";
    });
  }

  return <section aria-label={tr("Общие файлы", "Shared files")} className="space-y-4 text-sm">
    <nav aria-label={tr("Путь к папке", "Folder path")} className="flex flex-wrap items-center gap-2">
      <FolderTree aria-hidden size={18} />
      <button disabled={busy} type="button" className="underline" onClick={() => openFolder(0)}>{tr("Общие файлы", "Shared files")}</button>
      {folders.map((folder, index) => <span key={folder.id} className="flex items-center gap-2">
        / <button disabled={busy} type="button" className="break-all underline" onClick={() => openFolder(index + 1)}>{folder.name}</button>
      </span>)}
    </nav>
    <form className="flex flex-wrap items-center gap-2" onSubmit={event => {
      event.preventDefault();
      void change(async () => {
        await api.sharedStorage.folder(path, { name: name.trim(), parent_id: current?.id, theme });
        setName("");
      });
    }}>
      <input className={INPUT} aria-label={tr("Название папки", "Folder name")} placeholder={tr("Название папки", "Folder name")} maxLength={200} value={name} onChange={event => setName(event.target.value)} required />
      <select value={theme} className={INPUT} aria-label={tr("Тема папки", "Folder theme")} onChange={event => setTheme(event.target.value as StorageTheme)}>
        {Object.entries(THEMES).map(([id, info]) => <option value={id} key={id}>{info.label()}</option>)}
      </select>
      <Button type="submit" size="sm" disabled={busy || !name.trim()}>{tr("Создать папку", "Create folder")}</Button>
    </form>
    <form onSubmit={uploadFiles} className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input className="max-w-full" ref={uploadInput} type="file" multiple disabled={busy}
          aria-label={tr("Выбрать файлы", "Choose files")} onChange={event => setQueued(Array.from(event.target.files ?? []))} />
        <Button type="submit" size="sm" disabled={busy || queued.length === 0}>{tr("Загрузить", "Upload")}</Button>
      </div>
      <LocalPreviews files={queued} />
    </form>
    {result.error && <ErrorNote message={result.error} onRetry={result.reload} />}
    {result.loading && <Loading />}
    {result.data && !result.loading && !result.error && <>
      {result.data.folders.length > 0 && <ul className="grid grid-cols-2 gap-3 border-l border-sky-300 pl-3 sm:grid-cols-3 dark:border-sky-800">
        {result.data.folders.map(folder => {
          const info = THEMES[folder.theme];
          const Art = info.icon;
          return <li key={folder.id} className="min-w-0 rounded-xl border border-gray-200 p-2 dark:border-white/15">
            <button disabled={busy} type="button" className="block w-full space-y-2 text-left" onClick={() => openFolder(folders.length, folder)}>
              {folder.cover_id ? <img alt="" className="aspect-video w-full rounded-lg object-cover" src={imageUrl(folder.cover_id)} loading="lazy" /> :
                <div className={`grid aspect-video place-items-center rounded-lg bg-gray-100 dark:bg-white/5 ${info.color}`}><Art size={34} aria-hidden /></div>}
              <span className="block break-words font-medium">{folder.name}</span>
            </button>
            {folder.can_delete && <ConfirmButton size="sm" icon="trash" label={tr("Удалить папку", "Delete folder")} busy={busy}
              onConfirm={() => change(() => api.sharedStorage.remove(path, folder))} />}
          </li>;
        })}
      </ul>}
    </>}
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <select className={INPUT} aria-label={tr("Тип файлов", "File filter")} value={filter} onChange={event => setFilter(event.target.value as Filter)}>
          <option value="all">{tr("Все файлы", "All files")}</option>
          <option value="photos">{tr("Фото", "Photos")}</option>
          <option value="personal">{tr("Моё избранное", "My favorites")}</option>
          <option value="shared">{tr("Общее избранное", "Shared favorites")}</option>
        </select>
        <label>{tr("Загружено с", "Uploaded from")} <input type="date" className={INPUT} value={dateFrom} onChange={event => setDateFrom(event.target.value)} /></label>
        <label>{tr("по", "to")} <input type="date" className={INPUT} value={dateTo} onChange={event => setDateTo(event.target.value)} /></label>
        {!validDates && <span role="alert">{tr("Проверьте даты", "Check the dates")}</span>}
      </div>
      <form className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-300" onSubmit={event => {
        event.preventDefault();
        if (validRange) setRange({ start: Number(start), end: Number(end) });
      }}>
        <label>{tr("Файлы с №", "Files from #")} <input className={`${INPUT} w-16`} type="number" min="1" value={start} onChange={event => setStart(event.target.value)} /></label>
        <label>{tr("по №", "to #")} <input className={`${INPUT} w-16`} type="number" min="1" value={end} onChange={event => setEnd(event.target.value)} /></label>
        <Button size="sm" type="submit" disabled={!validRange}>{tr("Показать", "Show")}</Button>
        {result.data && !result.loading && !result.error && <span>{tr("Всего", "Total")} {result.data.total}</span>}
      </form>
    </div>
    {result.data && !result.loading && !result.error && <>
      {current?.cover_id && <Button size="sm" disabled={busy} onClick={() => change(async () => {
        await api.sharedStorage.cover(path, current.id, null);
        setFolders(items => items.map(folder => folder.id === current.id ? { ...folder, cover_id: null } : folder));
      })}>{tr("Убрать обложку", "Remove cover")}</Button>}
      {result.data.files.length === 0 && <p className="text-gray-500">{tr("Нет файлов в этом диапазоне", "No files in this range")}</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {result.data.files.map(file => <li key={file.id} className="min-w-0 space-y-2 rounded-xl border border-gray-200 p-3 dark:border-white/15">
          {file.image && <img src={imageUrl(file.id)} alt={file.name} loading="lazy" className="aspect-video w-full rounded-lg bg-gray-100 object-contain dark:bg-white/5" />}
          <div className="flex items-center gap-2">
            {!file.image && <File size={16} aria-hidden />}
            <FileDownload path={`${path}/files/${file.id}`} filename={file.name} className="min-w-0 break-all text-left underline" />
            {file.size !== null && <span className="shrink-0 text-xs text-gray-500">{formatSize(file.size)}</span>}
          </div>
          {file.image && <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy} aria-pressed={file.personal_favorite} onClick={() => change(() => api.sharedStorage.favorite(path, file.id, "personal", !file.personal_favorite))}>
              {file.personal_favorite ? "★" : "☆"} {tr("Моё", "Mine")}
            </Button>
            <Button size="sm" disabled={busy} aria-pressed={file.shared_favorite} onClick={() => change(() => api.sharedStorage.favorite(path, file.id, "shared", !file.shared_favorite))}>
              {file.shared_favorite ? "★" : "☆"} {tr("Общее", "Shared")}
            </Button>
            {current && <Button size="sm" disabled={busy || current.cover_id === file.id} onClick={() => change(async () => {
              await api.sharedStorage.cover(path, current.id, file.id);
              setFolders(items => items.map(folder => folder.id === current.id ? { ...folder, cover_id: file.id } : folder));
            })}>{current.cover_id === file.id ? tr("Обложка", "Cover") : tr("На обложку", "Set as cover")}</Button>}
          </div>}
          {file.can_delete && <ConfirmButton size="sm" icon="trash" label={tr("Удалить файл", "Delete file")} busy={busy}
            onConfirm={() => change(async () => {
              await api.sharedStorage.remove(path, file);
              setFolders(items => items.map(folder => folder.cover_id === file.id ? { ...folder, cover_id: null } : folder));
            })} />}
        </li>)}
      </ul>
    </>}
  </section>;
}
