import { createHash } from "node:crypto";

type OwnedSession = {
  owner: string;
  continuationToken: string | null;
};

type TurnWindow = {
  minute: number[];
  hour: number[];
};

const sessions = new Map<string, OwnedSession>();
const turns = new Map<string, TurnWindow>();
const reads = new Map<string, number[]>();

const CHAT_PER_MINUTE = 4;
const CHAT_PER_HOUR = 20;
const READS_PER_MINUTE = 80;

function prune(stamps: number[], windowMs: number, now: number): number[] {
  return stamps.filter((stamp) => now - stamp < windowMs);
}

export function callerKey(sub: string, stage: string): string {
  return `${stage}:${sub}`;
}

export function hostedSessionKey(sub: string, stage: string): string {
  const digest = createHash("sha256").update(`${stage}:${sub}`).digest("hex").slice(0, 32);
  return `desk:${digest}`;
}

export function rememberSession(
  owner: string,
  sessionId: string,
  continuationToken: string | null,
): void {
  sessions.set(sessionId, { owner, continuationToken });
}

export function ownedSession(owner: string, sessionId: string): OwnedSession | null {
  const record = sessions.get(sessionId);
  if (!record || record.owner !== owner) {
    return null;
  }
  return record;
}

export function takeChatTurn(owner: string): boolean {
  const now = Date.now();
  const current = turns.get(owner) ?? { minute: [], hour: [] };
  current.minute = prune(current.minute, 60_000, now);
  current.hour = prune(current.hour, 60 * 60_000, now);
  if (current.minute.length >= CHAT_PER_MINUTE || current.hour.length >= CHAT_PER_HOUR) {
    turns.set(owner, current);
    return false;
  }
  current.minute.push(now);
  current.hour.push(now);
  turns.set(owner, current);
  return true;
}

export function takeEventRead(owner: string): boolean {
  const now = Date.now();
  const current = prune(reads.get(owner) ?? [], 60_000, now);
  if (current.length >= READS_PER_MINUTE) {
    reads.set(owner, current);
    return false;
  }
  current.push(now);
  reads.set(owner, current);
  return true;
}

export function privateJson(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}
