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

function asTrimmedString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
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
      // Notification failures should never block saving a report
    }
  }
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

    const notifyPromise = sendAdminNotification(
      context.env,
      'New Submission Report - LittleSongForYou',
      `Report ID: ${id}\nNote Link: ${noteLink}\nReason: ${reason || '(No reason provided)'}`,
      'high'
    );

    if (typeof context.waitUntil === 'function') {
      context.waitUntil(notifyPromise);
    } else {
      await notifyPromise;
    }

    return Response.json({ configured: true, ok: true, id });
  } catch {
    return Response.json({ error: 'Unable to save report.' }, { status: 500 });
  }
}
