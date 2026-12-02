export type NavTab = 'home' | 'browse' | 'submit' | 'about';

export type CardTone = 'ivory' | 'mist' | 'linen' | 'obsidian';

export type MoodCategory = 'Nostalgic' | 'Grateful' | 'Hopeful' | 'Celebration';

export interface Dedication {
  id: string;
  recipient: string;
  sender: string;
  message: string;
  songTitle: string;
  artist: string;
  durationSec: number;
  mood: MoodCategory;
  tone: CardTone;
  coverImage: string;
  createdAtLabel: string;
  createdAtMs: number;
  plays: number;
}
