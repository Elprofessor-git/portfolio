// ─── Types ────────────────────────────────────────────────────────────────────

export interface SessionSummary {
  sessionId:    string;
  firstMessage: string;   // truncated to 60 chars
  messageCount: number;
  lastActivity: string;   // ISO date
  preview:      string;   // beginning of the last assistant response
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY  = 'chat-history-index';
const MAX_SESSIONS = 10;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function read(): SessionSummary[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SessionSummary[]) : [];
  } catch {
    return [];
  }
}

function write(sessions: SessionSummary[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch { /* quota exceeded — ignore */ }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function getSessions(): SessionSummary[] {
  return read();
}

export function saveSession(
  sessionId:    string,
  firstMessage: string,
  messageCount: number,
  preview:      string = '',
): void {
  const sessions = read();
  const idx      = sessions.findIndex((s) => s.sessionId === sessionId);

  const entry: SessionSummary = {
    sessionId,
    firstMessage: firstMessage.slice(0, 60),
    messageCount,
    lastActivity: new Date().toISOString(),
    preview:      preview.slice(0, 120),
  };

  if (idx >= 0) {
    sessions[idx] = entry;
  } else {
    sessions.unshift(entry);
    // Drop the oldest entry when the index exceeds the limit
    while (sessions.length > MAX_SESSIONS) sessions.pop();
  }

  write(sessions);
}

export function deleteSession(sessionId: string): void {
  write(read().filter((s) => s.sessionId !== sessionId));
}
