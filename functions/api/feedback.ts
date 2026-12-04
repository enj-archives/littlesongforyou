interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface NotifyEnv {
  NOTIFY_WEBHOOK_URL?: string;
  RESEND_API_KEY?: string;
  NOTIFY_EMAIL?: string;
  NOTIFY_FROM_EMAIL?: string;
}

interface PagesContext {
  request: Request;
  waitUntil?: (promise: Promise<unknown>) => void;
  env: NotifyEnv & {
    DB?: D1Database;
  };
}

function sanitizeHeaderValue(value: string, maxLen: number): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

async function sendAdminNotification(
  env: NotifyEnv,
  title: string,
  body: string,
  priority: 'default' | 'high' = 'default'
): Promise<void> {
  const safeTitle = sanitizeHeaderValue(title, 120);
  const safeBody = body.trim().slice(0, 1500);
  const tasks: Array<Promise<unknown>> = [];

  const webhookUrl = (env.NOTIFY_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    try {
      const parsed = new URL(webhookUrl);
      if (parsed.protocol === 'https:') {
        const isDiscord =
          parsed.hostname === 'discord.com' || parsed.hostname === 'discordapp.com';
        if (isDiscord) {
          tasks.push(
            fetch(webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                content: `**${safeTitle}**\n${safeBody}`.slice(0, 1900),
                allowed_mentions: { parse: [] },
              }),
            })
          );
        } else {
          tasks.push(
            fetch(webhookUrl, {
              method: 'POST',
              headers: {
                Title: safeTitle,
                Priority: priority,
                'Content-Type': 'text/plain; charset=utf-8',
              },
              body: safeBody,
            })
          );
        }
      }
    } catch {
      // Ignore malformed webhook URL
    }
  }

  const resendKey = (env.RESEND_API_KEY || '').trim();
  const notifyEmail = (env.NOTIFY_EMAIL || '').trim();
  if (resendKey && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notifyEmail)) {
    const fromEmail =
      sanitizeHeaderValue(env.NOTIFY_FROM_EMAIL || '', 160) ||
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
    try {
      await Promise.allSettled(tasks);
    } catch {
      // Notification failures should never block saving feedback
    }
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const db = context.env.DB;
  if (!db) {
    return Response.json({ configured: false });
  }

  try {
    const rawBody = await context.request.json();
    const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as {
      name?: unknown;
      topic?: unknown;
      note?: unknown;
    };

    const name =
      (typeof body.name === 'string' ? body.name : 'Visitor').trim().slice(0, 60) || 'Visitor';
    const topic =
      (typeof body.topic === 'string' ? body.topic : 'Suggestion').trim().slice(0, 40) ||
      'Suggestion';
    const note = (typeof body.note === 'string' ? body.note : '').trim().slice(0, 500);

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

    const notifyPromise = sendAdminNotification(
      context.env,
      `New Feedback (${topic}) - LittleSongForYou`,
      `From: ${name}\nTopic: ${topic}\nID: ${id}\n\nMessage:\n${note}`,
      'default'
    );

    if (typeof context.waitUntil === 'function') {
      context.waitUntil(notifyPromise);
    } else {
      await notifyPromise;
    }

    return Response.json({ configured: true, ok: true, id });
  } catch {
    return Response.json({ error: 'Unable to save feedback.' }, { status: 500 });
  }
}
