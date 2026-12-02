import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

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

  // 1. Fetch Spotify's public embed page for artist name, cover art, and 30s MP3 preview URL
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

  // 2. Fallback / supplement via official Spotify oEmbed endpoint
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
