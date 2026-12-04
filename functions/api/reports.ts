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
  env: NotifyEnv & {
    DB?: D1Database;
  };
}

function asTrimmedString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function sanitizeHeaderValue(value: string, maxLen: number): string {
  return value
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, maxLen);
}

function resolveWebhookUrl(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  if (!trimmed.includes('://')) {
    if (trimmed.startsWith('ntfy.sh/')) {
      const topic = trimmed.slice('ntfy.sh/'.length).trim();
      if (/^[A-Za-z0-9_-]{1,64}$/.test(topic)) {
        return `https://ntfy.sh/${topic}`;
      }
      return null;
    }
    if (/^[A-Za-z0-9_-]{1,64}$/.test(trimmed)) {
      return `https://ntfy.sh/${trimmed}`;
    }
    return null;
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
}

async function sendAdminNotification(
  env: NotifyEnv,
  title: string,
  body: string,
  priority: 'default' | 'high' = 'default'
): Promise<{ notifyConfigured: boolean; notified: boolean }> {
  const safeTitle = sanitizeHeaderValue(title, 120) || 'LittleSongForYou Alert';
  const safeBody = body.trim().slice(0, 1500);
  const tasks: Array<Promise<Response>> = [];

  const webhookUrl = resolveWebhookUrl(env.NOTIFY_WEBHOOK_URL || '');
  if (webhookUrl) {
    try {
      const parsed = new URL(webhookUrl);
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
            signal: AbortSignal.timeout(4000),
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
            signal: AbortSignal.timeout(4000),
          })
        );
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
        signal: AbortSignal.timeout(4000),
      })
    );
  }

  if (tasks.length === 0) {
    return { notifyConfigured: false, notified: false };
  }

  try {
    const results = await Promise.allSettled(tasks);
    const notified = results.some(
      (result) => result.status === 'fulfilled' && result.value.ok
    );
    return { notifyConfigured: true, notified };
  } catch {
    return { notifyConfigured: true, notified: false };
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
        `CREATE TABLE IF NOT EXISTS reports (
           id TEXT PRIMARY KEY,
           note_link TEXT NOT NULL,
           reason TEXT NOT NULL DEFAULT '',
           created_at_ms INTEGER NOT NULL
         )`
      )
      .run();

    await db
      .prepare(
        `INSERT INTO reports (id, note_link, reason, created_at_ms)
         VALUES (?, ?, ?, ?)`
      )
      .bind(id, noteLink, reason, createdAtMs)
      .run();

    const notifyResult = await sendAdminNotification(
      context.env,
      'New Submission Report - LittleSongForYou',
      `Report ID: ${id}\nNote Link: ${noteLink}\nReason: ${reason || '(No reason provided)'}`,
      'high'
    );

    return Response.json({
      configured: true,
      ok: true,
      id,
      notifyConfigured: notifyResult.notifyConfigured,
      notified: notifyResult.notified,
    });
  } catch {
    return Response.json({ error: 'Unable to save report.' }, { status: 500 });
  }
}
