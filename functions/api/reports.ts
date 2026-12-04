interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface PagesContext {
  request: Request;
  env: {
    DB?: D1Database;
  };
}

function asTrimmedString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function isValidNoteLink(link: string): boolean {
  if (!link) return false;
  const lower = link.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) {
    return false;
  }
  if (
    link.startsWith('#song/') ||
    link.startsWith('/#song/') ||
    link.startsWith('/song/') ||
    link.startsWith('ded-')
  ) {
    return true;
  }
  try {
    const parsed = new URL(link);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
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

    const noteLink = asTrimmedString(body.noteLink).slice(0, 300);
    const reason = asTrimmedString(body.reason).slice(0, 1000);

    if (!noteLink) {
      return Response.json(
        { error: 'Please paste the link of the note you want to report.' },
        { status: 400 }
      );
    }

    if (!isValidNoteLink(noteLink)) {
      return Response.json(
        { error: 'Please enter a valid note URL or message link.' },
        { status: 400 }
      );
    }

    const id = `rep-${Date.now()}`;
    const createdAtMs = Date.now();

    await db
      .prepare(
        `INSERT INTO reports (id, note_link, reason, created_at_ms)
         VALUES (?, ?, ?, ?)`
      )
      .bind(id, noteLink, reason, createdAtMs)
      .run();

    return Response.json({ configured: true, ok: true, id });
  } catch {
    return Response.json({ error: 'Unable to save report.' }, { status: 500 });
  }
}
