interface PagesContext {
  request: Request;
}

interface SpotifyEmbedEntity {
  name?: string;
  artists?: Array<{ name?: string }>;
  audioPreview?: { url?: string };
  visualIdentity?: {
    image?: Array<{ url?: string; maxWidth?: number }>;
  };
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

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawUrl = url.searchParams.get('url') || '';
  const trackId = extractSpotifyTrackId(rawUrl);

  if (!trackId) {
    return Response.json(
      {
        error:
          'Please paste a valid Spotify track link (e.g. https://open.spotify.com/track/...).',
      },
      { status: 400 }
    );
  }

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

  try {
    if (!title || !coverImage) {
      const oembedRes = await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`
      );
      if (oembedRes.ok) {
        const oembed = (await oembedRes.json()) as {
          title?: string;
          thumbnail_url?: string;
        };
        if (!title) title = oembed.title?.trim() || '';
        if (!coverImage) coverImage = oembed.thumbnail_url?.trim() || '';
      }
    }

    if (!title) {
      return Response.json({ error: 'Could not find that track on Spotify.' }, { status: 404 });
    }

    return Response.json({
      id: trackId,
      title,
      artist: artist || 'Spotify Artist',
      coverImage,
      previewUrl,
      spotifyUrl: canonicalUrl,
    });
  } catch {
    return Response.json(
      { error: 'Unable to load track details from Spotify.' },
      { status: 502 }
    );
  }
}
