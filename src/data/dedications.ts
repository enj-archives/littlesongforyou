import { Dedication } from '../types';

export const COVER_IMAGES = {
  midnightEcho: '/src/assets/images/cover_midnight_echo_1796215878542.jpg',
  goldenHour: '/src/assets/images/cover_golden_hour_1796215878857.jpg',
  cityRain: '/src/assets/images/cover_city_rain_1796215878485.jpg',
  paperBoats: '/src/assets/images/cover_paper_boats_1796215879986.jpg',
};

export const HERO_IMAGE = '/src/assets/images/hero_vinyl_letters_1796215877747.jpg';

export const INITIAL_DEDICATIONS: Dedication[] = [
  {
    id: 'ded-1',
    recipient: 'My Little Star',
    sender: 'Dad',
    message:
      'No matter how tall you grow or how fast the years pass, every time this melody plays I still see you dancing in the living room light. Keep dreaming wide.',
    songTitle: 'Vienna',
    artist: 'Billy Joel',
    durationSec: 214,
    mood: 'Hopeful',
    tone: 'ivory',
    coverImage: COVER_IMAGES.goldenHour,
    createdAtLabel: '2 hours ago',
    createdAtMs: Date.now() - 2 * 3600 * 1000,
    plays: 148,
  },
  {
    id: 'ded-2',
    recipient: 'Original Creator of SendTheSong',
    sender: 'A Grateful Listener',
    message:
      'Thank you for building a quiet corner of the internet where people could finally say the things they kept folded in their pockets. Your kindness lives on in every note.',
    songTitle: 'Holocene',
    artist: 'Bon Iver',
    durationSec: 336,
    mood: 'Grateful',
    tone: 'mist',
    coverImage: COVER_IMAGES.midnightEcho,
    createdAtLabel: '5 hours ago',
    createdAtMs: Date.now() - 5 * 3600 * 1000,
    plays: 312,
  },
  {
    id: 'ded-3',
    recipient: 'Elena',
    sender: 'Marcus',
    message:
      'Still remember driving down the coast with the windows cracked after graduation. Whenever this chorus hits, the rain outside sounds just like that Tuesday.',
    songTitle: 'Nightswimming',
    artist: 'R.E.M.',
    durationSec: 256,
    mood: 'Nostalgic',
    tone: 'obsidian',
    coverImage: COVER_IMAGES.cityRain,
    createdAtLabel: 'Yesterday',
    createdAtMs: Date.now() - 26 * 3600 * 1000,
    plays: 94,
  },
  {
    id: 'ded-4',
    recipient: 'Mom & Dad',
    sender: 'Hannah',
    message:
      'For every late-night pickup from practice, every warm meal left on the stove, and every quiet sacrifice you thought I never noticed.',
    songTitle: 'Landslide',
    artist: 'Fleetwood Mac',
    durationSec: 199,
    mood: 'Grateful',
    tone: 'linen',
    coverImage: COVER_IMAGES.paperBoats,
    createdAtLabel: '2 days ago',
    createdAtMs: Date.now() - 48 * 3600 * 1000,
    plays: 205,
  },
  {
    id: 'ded-5',
    recipient: 'Samir',
    sender: 'The Old Studio Crew',
    message:
      'You finally launched your first record shop. Put this on while sweeping up after opening night—we are all cheering for you from afar.',
    songTitle: 'Put Your Records On',
    artist: 'Corinne Bailey Rae',
    durationSec: 215,
    mood: 'Celebration',
    tone: 'ivory',
    coverImage: COVER_IMAGES.goldenHour,
    createdAtLabel: '4 days ago',
    createdAtMs: Date.now() - 96 * 3600 * 1000,
    plays: 176,
  },
  {
    id: 'ded-6',
    recipient: 'Clara',
    sender: 'Anonymous',
    message:
      'You lent me your umbrella outside the library in October and changed my whole semester. Hope this song finds you somewhere warm.',
    songTitle: 'Sea of Love',
    artist: 'Cat Power',
    durationSec: 140,
    mood: 'Nostalgic',
    tone: 'mist',
    coverImage: COVER_IMAGES.paperBoats,
    createdAtLabel: '6 days ago',
    createdAtMs: Date.now() - 144 * 3600 * 1000,
    plays: 83,
  },
];

const STORAGE_KEY = 'littlesongforyou_dedications_v1';

export function loadDedications(): Dedication[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DEDICATIONS;
    const parsed = JSON.parse(raw) as Dedication[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_DEDICATIONS;
    }
    return parsed;
  } catch {
    return INITIAL_DEDICATIONS;
  }
}

export function saveDedications(items: Dedication[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
