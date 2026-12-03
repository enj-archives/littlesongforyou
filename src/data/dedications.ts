import { Dedication, SpotifyTrack } from '../types';

export const HERO_IMAGE = '/assets/aistudio/Sunset_a92f2dd1.jpg';

export const INITIAL_DEDICATIONS: Dedication[] = [];
export const INITIAL_SONG_CATALOG: SpotifyTrack[] = [];

const DEDICATIONS_STORAGE_KEY = 'littlesongforyou_dedications_v2';
const CATALOG_STORAGE_KEY = 'littlesongforyou_song_catalog_v1';

export function loadDedications(): Dedication[] {
  try {
    const raw = window.localStorage.getItem(DEDICATIONS_STORAGE_KEY);
    if (!raw) return INITIAL_DEDICATIONS;
    const parsed = JSON.parse(raw) as Dedication[];
    if (!Array.isArray(parsed)) return INITIAL_DEDICATIONS;
    return parsed;
  } catch {
    return INITIAL_DEDICATIONS;
  }
}

export function saveDedications(items: Dedication[]): void {
  try {
    window.localStorage.setItem(DEDICATIONS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSongCatalog(): SpotifyTrack[] {
  try {
    const raw = window.localStorage.getItem(CATALOG_STORAGE_KEY);
    if (!raw) return INITIAL_SONG_CATALOG;
    const parsed = JSON.parse(raw) as SpotifyTrack[];
    if (!Array.isArray(parsed)) return INITIAL_SONG_CATALOG;
    return parsed;
  } catch {
    return INITIAL_SONG_CATALOG;
  }
}

export function saveSongCatalog(tracks: SpotifyTrack[]): void {
  try {
    window.localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(tracks));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function upsertSongInCatalog(
  catalog: SpotifyTrack[],
  track: SpotifyTrack
): SpotifyTrack[] {
  const existing = catalog.find((item) => item.id === track.id);
  if (existing) {
    return catalog.map((item) =>
      item.id === track.id
        ? {
            ...item,
            title: track.title || item.title,
            artist: track.artist || item.artist,
            coverImage: track.coverImage || item.coverImage,
            previewUrl: track.previewUrl || item.previewUrl,
            usedCount: (item.usedCount ?? 1) + 1,
          }
        : item
    );
  }
  return [{ ...track, usedCount: 1 }, ...catalog];
}

export function extractSpotifyTrackId(input: string): string | null {
  const trimmed = input.trim();
  const uriMatch = trimmed.match(/^spotify:track:([A-Za-z0-9]+)$/);
  if (uriMatch) return uriMatch[1];

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname !== 'open.spotify.com') return null;
    const match = parsed.pathname.match(/\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatPhilippineDateTime(timestampMs: number): string {
  try {
    const datePart = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(timestampMs));

    const timePart = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(timestampMs));

    return `${datePart} at ${timePart} (UTC+8, Philippine Time)`;
  } catch {
    return new Date(timestampMs).toUTCString();
  }
}

export function getDedicationShareUrl(id: string): string {
  return `${window.location.origin}/#song/${id}`;
}
