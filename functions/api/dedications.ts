interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface PagesContext {
  request: Request;
  env: {
    DB?: D1Database;
    TURNSTILE_SITE_KEY?: string;
    VITE_TURNSTILE_SITE_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
  };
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

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const db = context.env.DB;
  const turnstileSiteKey =
    context.env.VITE_TURNSTILE_SITE_KEY || context.env.TURNSTILE_SITE_KEY || '';
  const turnstileRequired = Boolean(context.env.TURNSTILE_SECRET_KEY);

  if (!db) {
    return Response.json({
      configured: false,
      dedications: [],
      songs: [],
      turnstileSiteKey,
      turnstileRequired,
    });
  }

  try {
    const dedRes = await db
      .prepare(
        `SELECT id, recipient, sender, message, spotify_track_id, spotify_url, preview_url, song_title, artist, cover_image, tone, created_at_ms
         FROM dedications
         ORDER BY created_at_ms DESC
         LIMIT 200`
      )
      .all<{
        id: string;
        recipient: string;
        sender: string;
        message: string;
        spotify_track_id: string;
        spotify_url: string;
        preview_url: string;
        song_title: string;
        artist: string;
        cover_image: string;
        tone: string;
        created_at_ms: number;
      }>();

    const songRes = await db
      .prepare(
        `SELECT id, title, artist, cover_image, preview_url, spotify_url, used_count
         FROM songs
         ORDER BY used_count DESC, updated_at_ms DESC
         LIMIT 200`
      )
      .all<{
        id: string;
        title: string;
        artist: string;
        cover_image: string;
        preview_url: string;
        spotify_url: string;
        used_count: number;
      }>();

    const dedications = (dedRes.results ?? []).map((row) => ({
      id: row.id,
      recipient: row.recipient,
      sender: row.sender,
      message: row.message,
      spotifyTrackId: row.spotify_track_id,
      spotifyUrl: row.spotify_url,
      previewUrl: row.preview_url,
      songTitle: row.song_title,
      artist: row.artist,
      coverImage: row.cover_image,
      tone: row.tone,
      createdAtMs: row.created_at_ms,
      createdAtLabel: formatRelativeTime(row.created_at_ms),
    }));

    const songs = (songRes.results ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      artist: row.artist,
      coverImage: row.cover_image,
      previewUrl: row.preview_url,
      spotifyUrl: row.spotify_url,
      usedCount: row.used_count,
    }));

    return Response.json({
      configured: true,
      dedications,
      songs,
      turnstileSiteKey,
      turnstileRequired,
    });
  } catch {
    return Response.json(
      { error: 'Unable to load dedications from database.' },
      { status: 500 }
    );
  }
}

function asTrimmedString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function asSafeHttpUrl(val: unknown): string {
  const str = asTrimmedString(val);
  if (!str) return '';
  try {
    const parsed = new URL(str);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? str : '';
  } catch {
    return '';
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const db = context.env.DB;
  if (!db) {
    return Response.json({ configured: false });
  }

  try {
    const rawBody = await context.request.json();
    const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<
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
      return Response.json(
        { error: 'Recipient, message, and Spotify song are required.' },
        { status: 400 }
      );
    }

    const turnstileSecret = (context.env.TURNSTILE_SECRET_KEY || '').trim();
    if (turnstileSecret) {
      const turnstileToken = asTrimmedString(body.turnstileToken);
      if (!turnstileToken) {
        return Response.json(
          { error: 'Please complete the Cloudflare verification check before publishing.' },
          { status: 400 }
        );
      }

      const verifyParams = new URLSearchParams();
      verifyParams.set('secret', turnstileSecret);
      verifyParams.set('response', turnstileToken);
      const clientIp = context.request.headers.get('CF-Connecting-IP');
      if (clientIp) {
        verifyParams.set('remoteip', clientIp);
      }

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
        return Response.json(
          { error: 'Cloudflare verification failed. Please retry the check.' },
          { status: 403 }
        );
      }
    }

    const id = asTrimmedString(body.id).slice(0, 80) || `ded-${Date.now()}`;
    const createdAtMs = typeof body.createdAtMs === 'number' ? body.createdAtMs : Date.now();

    await db
      .prepare(
        `INSERT INTO dedications (id, recipient, sender, message, spotify_track_id, spotify_url, preview_url, song_title, artist, cover_image, tone, created_at_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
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
        createdAtMs
      )
      .run();

    await db
      .prepare(
        `INSERT INTO songs (id, title, artist, cover_image, preview_url, spotify_url, used_count, updated_at_ms)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           artist = excluded.artist,
           cover_image = excluded.cover_image,
           preview_url = excluded.preview_url,
           used_count = songs.used_count + 1,
           updated_at_ms = excluded.updated_at_ms`
      )
      .bind(
        spotifyTrackId,
        songTitle,
        artist,
        coverImage,
        previewUrl,
        spotifyUrl,
        createdAtMs
      )
      .run();

    return Response.json({ configured: true, ok: true, id });
  } catch {
    return Response.json(
      { error: 'Unable to save dedication to database.' },
      { status: 500 }
    );
  }
}
