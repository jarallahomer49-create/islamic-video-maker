export interface SavedVideoRecord {
  id: string;
  title: string;
  mode: 'quran' | 'hadith';
  dateStr: string;
  durationMs: number;
  blobUrl?: string;
  aspectRatio: string;
  details: string;
}

const STORAGE_KEY = 'islamic_video_maker_saved_videos_v1';
const LEGACY_STORAGE_KEY = 'mishkat_saved_videos_v1';

// Guest work lives under the shared legacy key; each signed-in account gets its own library key,
// so a logged-in user only ever sees their own library (never the local/guest one).
function storageKey(scope?: string): string {
  const clean = (scope || '').trim();
  return clean ? `${STORAGE_KEY}__${clean}` : STORAGE_KEY;
}

export function getSavedVideos(scope?: string): SavedVideoRecord[] {
  try {
    const key = storageKey(scope);
    const scoped = localStorage.getItem(key);
    // Only the guest/legacy library falls back to the pre-existing key for continuity.
    const raw = scoped ?? (scope ? null : localStorage.getItem(LEGACY_STORAGE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedVideoRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVideoRecord(
  record: Omit<SavedVideoRecord, 'id' | 'dateStr'>,
  scope?: string
): SavedVideoRecord[] {
  try {
    const existing = getSavedVideos(scope);
    const newItem: SavedVideoRecord = {
      ...record,
      id: `vid-${Date.now()}`,
      dateStr: new Date().toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    const updated = [newItem, ...existing].slice(0, 20); // keep last 20 records
    localStorage.setItem(storageKey(scope), JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function deleteSavedVideoRecord(id: string, scope?: string): SavedVideoRecord[] {
  try {
    const existing = getSavedVideos(scope);
    const updated = existing.filter((v) => v.id !== id);
    localStorage.setItem(storageKey(scope), JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}
