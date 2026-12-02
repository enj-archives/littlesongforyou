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

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const db = context.env.DB;
  if (!db) {
    return Response.json({ configured: false });
  }

  try {
    const body = (await context.request.json()) as {
      name?: string;
      topic?: string;
      note?: string;
    };

    const name = (body.name || 'Visitor').trim().slice(0, 60) || 'Visitor';
    const topic = (body.topic || 'Suggestion').trim().slice(0, 40) || 'Suggestion';
    const note = (body.note || '').trim().slice(0, 500);

    if (!note) {
      return Response.json({ error: 'Feedback message is required.' }, { status: 400 });
    }

    const id = `fb-${Date.now()}`;
    const createdAtMs = Date.now();

    await db
      .prepare(
        `INSERT INTO feedback (id, name, topic, note, created_at_ms)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(id, name, topic, note, createdAtMs)
      .run();

    return Response.json({ configured: true, ok: true, id });
  } catch {
    return Response.json({ error: 'Unable to save feedback.' }, { status: 500 });
  }
}
