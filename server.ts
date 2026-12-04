import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

interface StoredDedication {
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
  tone: string;
  createdAtMs: number;
}

interface StoredSong {
  id: string;
  title: string;
  artist: string;
  coverImage: string;
  previewUrl: string;
  spotifyUrl: string;
  usedCount: number;
}

interface StoredFeedback {
  id: string;
  name: string;
  topic: string;
  note: string;
  createdAtMs: number;
}

interface StoredReport {
  id: string;
  noteLink: string;
  reason: string;
  createdAtMs: number;
}

interface LocalStore {
  dedications: StoredDedication[];
  songs: StoredSong[];
  feedback: StoredFeedback[];
  reports: StoredReport[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

function readStore(): LocalStore {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return { dedications: [], songs: [], feedback: [], reports: [] };
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalStore>;
    return {
      dedications: Array.isArray(parsed.dedications) ? parsed.dedications : [],
      songs: Array.isArray(parsed.songs) ? parsed.songs : [],
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };
  } catch {
    return { dedications: [], songs: [], feedback: [], reports: [] };
  }
}

function writeStore(store: LocalStore) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // Ignore local write errors
  }
}

function formatRelativeTime(createdAtMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - createdAtMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

function extractSpotifyTrackId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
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

interface SpotifyEmbedEntity {
  name?: string;
  artists?: Array<{ name?: string }>;
  audioPreview?: { url?: string };
  visualIdentity?: {
    image?: Array<{ url?: string; maxWidth?: number }>;
  };
}

async function fetchSpotifyTrackMetadata(trackId: string) {
  const canonicalUrl = `https://open.spotify.com/track/${trackId}`;
  let title = '';
  let artist = '';
  let coverImage = '';
  let previewUrl = '';

  try {
    const embedRes = await fetch(`https://open.spotify.com/embed/track/${trackId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; LittleSongForYou/1.0)',
      },
    });
    if (embedRes.ok) {
      const html = await embedRes.text();
      const nextDataMatch = html.match(
        /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/
      );
      if (nextDataMatch) {
        const parsed = JSON.parse(nextDataMatch[1]) as {
          props?: { pageProps?: { state?: { data?: { entity?: SpotifyEmbedEntity } } } };
        };
        const entity = parsed.props?.pageProps?.state?.data?.entity;
        if (entity) {
          title = entity.name?.trim() || '';
          artist =
            entity.artists
              ?.map((a) => a.name?.trim())
              .filter(Boolean)
              .join(', ') || '';
          previewUrl = entity.audioPreview?.url?.trim() || '';
          const images = entity.visualIdentity?.image ?? [];
          const preferred =
            images.find((img) => (img.maxWidth ?? 0) >= 300) || images[0];
          coverImage = preferred?.url?.trim() || '';
        }
      }
    }
  } catch {
    // Fall back to oEmbed below
  }

  if (!title || !coverImage) {
    const oembedRes = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`
    );
    if (!oembedRes.ok && !title) {
      return null;
    }
    if (oembedRes.ok) {
      const oembed = (await oembedRes.json()) as {
        title?: string;
        thumbnail_url?: string;
      };
      if (!title) title = oembed.title?.trim() || '';
      if (!coverImage) coverImage = oembed.thumbnail_url?.trim() || '';
    }
  }

  if (!title) return null;

  return {
    id: trackId,
    title,
    artist: artist || 'Spotify Artist',
    coverImage,
    previewUrl,
    spotifyUrl: canonicalUrl,
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  const asTrimmedString = (val: unknown) => (typeof val === 'string' ? val.trim() : '');
  const asSafeHttpUrl = (val: unknown) => {
    const str = asTrimmedString(val);
    if (!str) return '';
    try {
      const parsed = new URL(str);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? str : '';
    } catch {
      return '';
    }
  };

  app.get('/api/dedications', (_req, res) => {
    const store = readStore();
    const dedications = store.dedications.map((item) => ({
      ...item,
      createdAtLabel: formatRelativeTime(item.createdAtMs),
    }));
    const turnstileSiteKey =
      process.env.VITE_TURNSTILE_SITE_KEY || process.env.TURNSTILE_SITE_KEY || '';
    const turnstileRequired = Boolean(process.env.TURNSTILE_SECRET_KEY);
    res.json({
      configured: true,
      dedications,
      songs: store.songs,
      turnstileSiteKey,
      turnstileRequired,
    });
  });

  app.post('/api/dedications', async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const recipient = asTrimmedString(body.recipient).slice(0, 60);
    const sender = asTrimmedString(body.sender).slice(0, 50) || 'Anonymous';
    const message = asTrimmedString(body.message);
    const spotifyTrackId = asTrimmedString(body.spotifyTrackId).slice(0, 64);
    const spotifyUrl = asSafeHttpUrl(body.spotifyUrl);
    const previewUrl = asSafeHttpUrl(body.previewUrl);
    const songTitle = asTrimmedString(body.songTitle).slice(0, 120);
    const artist = asTrimmedString(body.artist).slice(0, 120) || 'Spotify Artist';
    const coverImage = asSafeHttpUrl(body.coverImage);
    const rawTone = asTrimmedString(body.tone);
    const tone = ['ivory', 'mist', 'linen', 'obsidian'].includes(rawTone)
      ? rawTone
      : 'ivory';

    if (!recipient || !message || !spotifyTrackId || !songTitle) {
      res.status(400).json({ error: 'Recipient, message, and Spotify song are required.' });
      return;
    }

    const turnstileSecret = (process.env.TURNSTILE_SECRET_KEY || '').trim();
    if (turnstileSecret) {
      const turnstileToken = asTrimmedString(body.turnstileToken);
      if (!turnstileToken) {
        res.status(400).json({
          error: 'Please complete the Cloudflare verification check before publishing.',
        });
        return;
      }

      try {
        const verifyParams = new URLSearchParams();
        verifyParams.set('secret', turnstileSecret);
        verifyParams.set('response', turnstileToken);
        const verifyRes = await fetch(
          'https://challenges.cloudflare.com/turnstile/v0/siteverify',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: verifyParams.toString(),
          }
        );
        const verifyData = (await verifyRes.json()) as { success?: boolean };
        if (!verifyRes.ok || !verifyData.success) {
          res.status(403).json({
            error: 'Cloudflare verification failed. Please retry the check.',
          });
          return;
        }
      } catch {
        res.status(502).json({ error: 'Unable to verify Cloudflare security check.' });
        return;
      }
    }

    const store = readStore();
    const createdAtMs = typeof body.createdAtMs === 'number' ? body.createdAtMs : Date.now();
    const id = asTrimmedString(body.id).slice(0, 80) || `ded-${createdAtMs}`;

    const entry: StoredDedication = {
      id,
      recipient,
      sender,
      message,
      spotifyTrackId,
      spotifyUrl,
      previewUrl,
      songTitle,
      artist,
      coverImage,
      tone,
      createdAtMs,
    };

    store.dedications = [entry, ...store.dedications];

    const existingSong = store.songs.find((s) => s.id === spotifyTrackId);
    if (existingSong) {
      existingSong.title = songTitle;
      existingSong.artist = artist;
      existingSong.coverImage = coverImage || existingSong.coverImage;
      existingSong.previewUrl = previewUrl || existingSong.previewUrl;
      existingSong.usedCount += 1;
    } else {
      store.songs = [
        {
          id: spotifyTrackId,
          title: songTitle,
          artist,
          coverImage,
          previewUrl,
          spotifyUrl,
          usedCount: 1,
        },
        ...store.songs,
      ];
    }

    writeStore(store);
    res.json({ configured: true, ok: true, id });
  });

  const sanitizeHeaderValue = (value: string, maxLen: number) =>
    value
      .replace(/[\r\n]+/g, ' ')
      .replace(/[^\x20-\x7E]/g, '')
      .trim()
      .slice(0, maxLen);

  const resolveWebhookUrl = (rawValue: string): string | null => {
    const trimmed = rawValue.trim();
    if (!trimmed) return null;
    if (!trimmed.includes('://')) {
      if (trimmed.startsWith('ntfy.sh/')) {
        const topic = trimmed.slice('ntfy.sh/'.length).trim();
        return /^[A-Za-z0-9_-]{1,64}$/.test(topic) ? `https://ntfy.sh/${topic}` : null;
      }
      return /^[A-Za-z0-9_-]{1,64}$/.test(trimmed) ? `https://ntfy.sh/${trimmed}` : null;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' && parsed.hostname === 'ntfy.sh') {
        parsed.protocol = 'https:';
        return parsed.toString();
      }
      return parsed.protocol === 'https:' ? parsed.toString() : null;
    } catch {
      return null;
    }
  };

  const sendAdminNotification = (
    title: string,
    bodyText: string,
    priority: 'default' | 'high' = 'default'
  ) => {
    const safeTitle = sanitizeHeaderValue(title, 120) || 'LittleSongForYou Alert';
    const safeBody = bodyText.trim().slice(0, 1500);
    const tasks: Array<Promise<unknown>> = [];

    const tgToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const tgChatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
    if (/^\d+:[A-Za-z0-9_-]+$/.test(tgToken) && /^-?\d+$/.test(tgChatId)) {
      tasks.push(
        fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: tgChatId,
            text: `${safeTitle}\n\n${safeBody}`.slice(0, 3800),
            disable_web_page_preview: true,
          }),
        })
      );
    }

    const explicitDiscordUrl = resolveWebhookUrl(process.env.DISCORD_WEBHOOK_URL || '');
    const genericWebhookUrl = resolveWebhookUrl(process.env.NOTIFY_WEBHOOK_URL || '');
    const discordUrls = new Set<string>();
    for (const candidate of [explicitDiscordUrl, genericWebhookUrl]) {
      if (!candidate) continue;
      try {
        const parsed = new URL(candidate);
        if (
          parsed.hostname === 'discord.com' ||
          parsed.hostname.endsWith('.discord.com') ||
          parsed.hostname === 'discordapp.com' ||
          parsed.hostname.endsWith('.discordapp.com')
        ) {
          discordUrls.add(candidate);
        }
      } catch {
        // Ignore invalid URL
      }
    }

    for (const discordUrl of discordUrls) {
      tasks.push(
        fetch(discordUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'LittleSongForYouAlerts (https://littlesongforyou.pages.dev, 1.0)',
          },
          body: JSON.stringify({
            username: 'LittleSongForYou',
            allowed_mentions: { parse: [] },
            embeds: [
              {
                title: safeTitle,
                description: safeBody.slice(0, 1900),
                color: priority === 'high' ? 0xdc2626 : 0x1e3a8a,
                timestamp: new Date().toISOString(),
              },
            ],
          }),
        })
      );
    }

    if (genericWebhookUrl && !discordUrls.has(genericWebhookUrl)) {
      const ntfyHeaders: Record<string, string> = {
        Title: safeTitle,
        Priority: priority,
        'Content-Type': 'text/plain; charset=utf-8',
      };
      const ntfyToken = sanitizeHeaderValue(process.env.NTFY_TOKEN || '', 200);
      if (ntfyToken) {
        ntfyHeaders.Authorization = `Bearer ${ntfyToken}`;
      }
      tasks.push(
        fetch(genericWebhookUrl, {
          method: 'POST',
          headers: ntfyHeaders,
          body: safeBody,
        })
      );
    }

    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    const notifyEmail = (process.env.NOTIFY_EMAIL || '').trim();
    if (resendKey && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notifyEmail)) {
      const fromEmail =
        sanitizeHeaderValue(process.env.NOTIFY_FROM_EMAIL || '', 160) ||
        'LittleSongForYou <onboarding@resend.dev>';
      tasks.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [notifyEmail],
            subject: safeTitle,
            text: safeBody,
          }),
        })
      );
    }

    if (tasks.length > 0) {
      void Promise.allSettled(tasks);
    }
  };

  app.post('/api/feedback', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const name = asTrimmedString(body.name).slice(0, 60) || 'Visitor';
    const topic = asTrimmedString(body.topic).slice(0, 40) || 'Suggestion';
    const note = asTrimmedString(body.note).slice(0, 500);

    if (!note) {
      res.status(400).json({ error: 'Feedback message is required.' });
      return;
    }

    const store = readStore();
    const id = `fb-${Date.now()}`;
    store.feedback = [{ id, name, topic, note, createdAtMs: Date.now() }, ...store.feedback];
    writeStore(store);

    sendAdminNotification(
      `New Feedback (${topic}) - LittleSongForYou`,
      `From: ${name}\nTopic: ${topic}\nID: ${id}\n\nMessage:\n${note}`,
      'default'
    );

    res.json({ configured: true, ok: true, id });
  });

  app.post('/api/reports', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const noteLink = asTrimmedString(body.noteLink).slice(0, 300);
    const reason = asTrimmedString(body.reason).slice(0, 1000);

    if (!noteLink) {
      res.status(400).json({ error: 'Please paste the link of the note you want to report.' });
      return;
    }

    const lower = noteLink.toLowerCase();
    const isRelativeNote =
      noteLink.startsWith('#song/') ||
      noteLink.startsWith('/#song/') ||
      noteLink.startsWith('/song/') ||
      noteLink.startsWith('ded-');
    let isValid = isRelativeNote;
    if (!isValid && !lower.startsWith('javascript:') && !lower.startsWith('data:')) {
      try {
        const parsed = new URL(noteLink);
        isValid = parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        isValid = false;
      }
    }

    if (!isValid) {
      res.status(400).json({ error: 'Please enter a valid note URL or message link.' });
      return;
    }

    const store = readStore();
    const id = `rep-${Date.now()}`;
    store.reports = [{ id, noteLink, reason, createdAtMs: Date.now() }, ...store.reports];
    writeStore(store);

    sendAdminNotification(
      'New Submission Report - LittleSongForYou',
      `Report ID: ${id}\nNote Link: ${noteLink}\nReason: ${reason || '(No reason provided)'}`,
      'high'
    );

    res.json({ configured: true, ok: true, id });
  });

  app.get('/api/spotify-oembed', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const trackId = extractSpotifyTrackId(rawUrl);

    if (!trackId) {
      res.status(400).json({
        error:
          'Please paste a valid Spotify track link (e.g. https://open.spotify.com/track/...).',
      });
      return;
    }

    try {
      const metadata = await fetchSpotifyTrackMetadata(trackId);
      if (!metadata) {
        res.status(404).json({ error: 'Could not find that track on Spotify.' });
        return;
      }
      res.json(metadata);
    } catch {
      res.status(502).json({ error: 'Unable to load track details from Spotify.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
