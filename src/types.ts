export type NavTab = 'home' | 'browse' | 'submit' | 'history' | 'about' | 'song';

export type CardTone = 'ivory' | 'mist' | 'linen' | 'obsidian';

export interface SpotifyTrack {
  id: string;
  title: string;
  artist: string;
  coverImage: string;
  previewUrl: string;
  spotifyUrl: string;
  usedCount?: number;
}

export interface Dedication {
  id: string;
  recipient: string;
  sender: string;
  message: string;
  spotifyTrackId: string;
  spotifyUrl: string;
  previewUrl: string;
  songTitle: string;
  artist: string;
  coverImage: string;
  tone: CardTone;
  createdAtLabel: string;
  createdAtMs: number;
}
