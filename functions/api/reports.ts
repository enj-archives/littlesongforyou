interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface NotifyEnv {
  NOTIFY_WEBHOOK_URL?: string;
  NTFY_TOKEN?: string;
  DISCORD_WEBHOOK_URL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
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

async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit,
  timeoutMs = 4500
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok || (res.status < 500 && res.status !== 429)) {
        return res;
      }
      lastError = res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
    if (attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }
  if (lastError instanceof Response) {
    return lastError;
  }
  throw lastError instanceof Error ? lastError : new Error('Notification request failed');
}

async function sendAdminNotification(
  env: NotifyEnv,
  title: string,
  body: string,
  priority: 'default' | 'high' = 'default'
): Promise<{ notifyConfigured: boolean; notified: boolean; status: string }> {
  const safeTitle = sanitizeHeaderValue(title, 120) || 'LittleSongForYou Alert';
  const safeBody = body.trim().slice(0, 1500);
  const tasks: Array<Promise<Response>> = [];

  // 1) Telegram Bot (immune to shared worker IP limits)
  const tgToken = (env.TELEGRAM_BOT_TOKEN || '').trim();
  const tgChatId = (env.TELEGRAM_CHAT_ID || '').trim();
  if (/^\d+:[A-Za-z0-9_-]+$/.test(tgToken) && /^-?\d+$/.test(tgChatId)) {
    tasks.push(
      fetchWithTimeoutAndRetry(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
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

  // 2) Discord Webhook (either DISCORD_WEBHOOK_URL or Discord URL in NOTIFY_WEBHOOK_URL)
  const explicitDiscordUrl = resolveWebhookUrl(env.DISCORD_WEBHOOK_URL || '');
  const genericWebhookUrl = resolveWebhookUrl(env.NOTIFY_WEBHOOK_URL || '');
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
      fetchWithTimeoutAndRetry(discordUrl, {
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

  // 3) ntfy / generic HTTPS webhook (if NOTIFY_WEBHOOK_URL is not Discord)
  if (genericWebhookUrl && !discordUrls.has(genericWebhookUrl)) {
    const ntfyHeaders: Record<string, string> = {
      Title: safeTitle,
      Priority: priority,
      'Content-Type': 'text/plain; charset=utf-8',
    };
    const ntfyToken = sanitizeHeaderValue(env.NTFY_TOKEN || '', 200);
    if (ntfyToken) {
      ntfyHeaders.Authorization = `Bearer ${ntfyToken}`;
    }
    tasks.push(
      fetchWithTimeoutAndRetry(genericWebhookUrl, {
        method: 'POST',
        headers: ntfyHeaders,
        body: safeBody,
      })
    );
  }

  // 4) Resend Email (immune to shared worker IP limits)
  const resendKey = (env.RESEND_API_KEY || '').trim();
  const notifyEmail = (env.NOTIFY_EMAIL || '').trim();
  if (resendKey && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notifyEmail)) {
    const fromEmail =
      sanitizeHeaderValue(env.NOTIFY_FROM_EMAIL || '', 160) ||
      'LittleSongForYou <onboarding@resend.dev>';
    tasks.push(
      fetchWithTimeoutAndRetry('https://api.resend.com/emails', {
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

  if (tasks.length === 0) {
    return { notifyConfigured: false, notified: false, status: 'not_configured' };
  }

  try {
    const results = await Promise.allSettled(tasks);
    let anyOk = false;
    let sawRateLimit = false;
    for (const result of results) {
      if (result.status === 'fulfilled') {
        if (result.value.ok) {
          anyOk = true;
        } else if (result.value.status === 429) {
          sawRateLimit = true;
        }
      }
    }
    return {
      notifyConfigured: true,
      notified: anyOk,
      status: anyOk ? 'sent' : sawRateLimit ? 'rate_limited' : 'failed',
    };
  } catch {
    return { notifyConfigured: true, notified: false, status: 'failed' };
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
      notifyStatus: notifyResult.status,
    });
  } catch {
    return Response.json({ error: 'Unable to save report.' }, { status: 500 });
  }
}
