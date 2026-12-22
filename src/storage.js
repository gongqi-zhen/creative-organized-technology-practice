import { BRAND } from './brand.js';
import { hydrateProject } from './model.js';

function readRaw(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function loadWorkspace() {
  if (typeof localStorage === 'undefined') {
    return { projects: [], status: 'unavailable' };
  }

  try {
    let raw = readRaw(BRAND.storageKey);
    let migratedFrom = '';

    if (!raw) {
      raw = readRaw(BRAND.legacyStorageKey);
      if (raw) migratedFrom = BRAND.legacyStorageKey;
    }

    if (!raw) return { projects: [], status: 'empty' };

    const data = JSON.parse(raw);
    const projects = Array.isArray(data?.projects)
      ? data.projects.map((p) => hydrateProject(p))
      : [];

    if (migratedFrom) {
      try {
        localStorage.setItem(BRAND.storageKey, raw);
      } catch {
        /* 読み込みは続ける。次の保存で再試行される。 */
      }
    }

    return { projects, status: 'ok', migratedFrom };
  } catch (error) {
    // 壊れたデータを黙って捨てない。上書きを防ぐため、呼び出し側で保存を止める。
    const raw = readRaw(BRAND.storageKey) ?? readRaw(BRAND.legacyStorageKey);
    if (raw) {
      try {
        localStorage.setItem(BRAND.backupKey, raw);
      } catch {
        /* ignore */
      }
    }
    return { projects: [], status: 'error', error };
  }
}

export function saveWorkspace(projects) {
  if (typeof localStorage === 'undefined') return false;
  try {
    const next = JSON.stringify({
      version: 2,
      savedAt: new Date().toISOString(),
      projects,
    });
    const prev = localStorage.getItem(BRAND.storageKey);
    if (prev && prev !== next) {
      try {
        localStorage.setItem(BRAND.backupKey, prev);
      } catch {
        /* backup は best effort */
      }
    }
    localStorage.setItem(BRAND.storageKey, next);
    return true;
  } catch {
    return false;
  }
}

export function readBackup() {
  if (typeof localStorage === 'undefined') return '';
  try {
    return localStorage.getItem(BRAND.backupKey) ?? '';
  } catch {
    return '';
  }
}

export function clearWorkspace() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(BRAND.storageKey);
    localStorage.removeItem(BRAND.legacyStorageKey);
  } catch {
    /* ignore */
  }
}

const TRASH_KEY = 'creative-practice.trash.v1';

export function loadTrash() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TRASH_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return (Array.isArray(data?.items) ? data.items : [])
      .slice(0, 50)
      .map((item) => ({
        project: hydrateProject(item?.project),
        deletedAt: typeof item?.deletedAt === 'string' ? item.deletedAt : '',
      }));
  } catch {
    return [];
  }
}

export function saveTrash(items) {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(
      TRASH_KEY,
      JSON.stringify({ version: 1, items: items.slice(0, 50) }),
    );
    return true;
  } catch {
    return false;
  }
}

const FOOTSTEPS_KEY = 'creative-practice.footsteps.v1';

export function loadFootsteps() {
  const empty = { intro: '', notes: {}, custom: [] };
  if (typeof localStorage === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(FOOTSTEPS_KEY);
    if (!raw) return empty;
    const data = JSON.parse(raw);
    const notes = {};
    for (const [id, note] of Object.entries(data?.notes ?? {})) {
      if (typeof id === 'string' && typeof note === 'string') notes[id] = note;
    }
    return {
      intro: typeof data?.intro === 'string' ? data.intro : '',
      notes,
      custom: Array.isArray(data?.custom)
        ? data.custom
            .slice(0, 100)
            .map((place) => ({
              id: typeof place?.id === 'string' ? place.id : '',
              name: typeof place?.name === 'string' ? place.name : '',
              place: typeof place?.place === 'string' ? place.place : '',
              note: typeof place?.note === 'string' ? place.note : '',
            }))
            .filter((place) => place.id && place.name)
        : [],
    };
  } catch {
    return empty;
  }
}

export function saveFootsteps(footsteps) {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(
      FOOTSTEPS_KEY,
      JSON.stringify({
        version: 1,
        intro: footsteps.intro ?? '',
        notes: footsteps.notes ?? {},
        custom: (footsteps.custom ?? []).slice(0, 100),
      }),
    );
    return true;
  } catch {
    return false;
  }
}
