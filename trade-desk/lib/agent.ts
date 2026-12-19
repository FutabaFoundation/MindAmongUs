const SESSION_ID = /^ses_[A-Za-z0-9]+$/;
const APPLICATION_ID = /^[0-9a-f-]{36}$/i;

export type DeskMode = "hosted" | "local" | "unconfigured";

export type AgentEvent = {
  index: number;
  type: string;
  data?: {
    text?: string;
    result?: string;
    message?: string;
    finishReason?: string;
  };
};

function trimSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export function deskMode(): DeskMode {
  if (process.env.AGENT_ALIAS_URL && process.env.AGENT_ALIAS_TOKEN) {
    return "hosted";
  }
  if (process.env.AGENT_LOCAL_URL) {
    return "local";
  }
  if (process.env.NODE_ENV !== "production") {
    return "local";
  }
  return "unconfigured";
}

function localBase(): string {
  return trimSlash(process.env.AGENT_LOCAL_URL || "http://127.0.0.1:3010");
}

function hostedBase(): string {
  const raw = process.env.AGENT_ALIAS_URL;
  if (!raw) {
    throw new Error("AGENT_ALIAS_URL is not set");
  }
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("AGENT_ALIAS_URL must be http or https");
  }
  return trimSlash(url.toString());
}

function aliasHeaders(): HeadersInit {
  const token = process.env.AGENT_ALIAS_TOKEN;
  if (!token) {
    throw new Error("AGENT_ALIAS_TOKEN is not set");
  }
  return {
    "content-type": "application/json",
    "X-Agent-Alias-Token": token,
  };
}

export function assertSessionId(sessionId: string): void {
  if (!SESSION_ID.test(sessionId)) {
    throw new Error("invalid session id");
  }
}

export async function startTurn(
  message: string,
  sessionKey: string,
  existing?: { sessionId: string; continuationToken: string },
): Promise<{
  sessionId: string;
  continuationToken: string | null;
  mode: DeskMode;
}> {
  const mode = deskMode();
  if (mode === "unconfigured") {
    throw new Error("The desk is not connected to the analyst yet.");
  }

  if (mode === "local") {
    if (existing) {
      assertSessionId(existing.sessionId);
      const response = await fetch(`${localBase()}/v1/session/${existing.sessionId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          continuationToken: existing.continuationToken,
          message,
        }),
      });
      const body = (await response.json()) as {
        continuationToken?: string;
        message?: string;
      };
      if (!response.ok) {
        throw new Error(body.message || `Local follow-up returned ${response.status}`);
      }
      return {
        sessionId: existing.sessionId,
        continuationToken: body.continuationToken ?? existing.continuationToken,
        mode,
      };
    }

    const response = await fetch(`${localBase()}/v1/session`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message, title: "Trade desk" }),
    });
    const body = (await response.json()) as {
      ok?: boolean;
      sessionId?: string;
      continuationToken?: string;
      message?: string;
    };
    if (!response.ok || !body.sessionId) {
      throw new Error(body.message || `Local analyst returned ${response.status}`);
    }
    return {
      sessionId: body.sessionId,
      continuationToken: body.continuationToken ?? null,
      mode,
    };
  }

  const response = await fetch(`${hostedBase()}/v1/channels/desk/message`, {
    method: "POST",
    headers: {
      ...aliasHeaders(),
      "X-BDK-Session-Key": sessionKey,
    },
    body: JSON.stringify({ message }),
  });
  const body = (await response.json()) as {
    sessionId?: string;
    message?: string;
  };
  if (!response.ok || !body.sessionId) {
    throw new Error(body.message || `Hosted analyst returned ${response.status}`);
  }
  return { sessionId: body.sessionId, continuationToken: null, mode };
}

export async function followUp(
  sessionId: string,
  continuationToken: string,
  message: string,
): Promise<void> {
  assertSessionId(sessionId);
  const response = await fetch(`${localBase()}/v1/session/${sessionId}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ continuationToken, message }),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message || `Local follow-up returned ${response.status}`);
  }
}

export async function readLocalContinuation(sessionId: string): Promise<string | null> {
  assertSessionId(sessionId);
  return null;
}

function hostedEventsUrl(sessionId: string): string {
  const applicationId =
    process.env.AGENT_APPLICATION_ID || "22597577-d5b7-4a2c-a165-358ab9478a53";
  if (!APPLICATION_ID.test(applicationId)) {
    throw new Error("AGENT_APPLICATION_ID is invalid");
  }
  const origin = new URL(hostedBase()).origin;
  return `${origin}/v1/agent-sdk/${applicationId}/sessions/${sessionId}/events`;
}

export async function readEvents(
  sessionId: string,
  afterEventIndex: number,
): Promise<{ status: string; events: AgentEvent[] }> {
  assertSessionId(sessionId);
  const mode = deskMode();
  if (mode === "unconfigured") {
    throw new Error("The desk is not connected to the analyst yet.");
  }

  if (mode === "local") {
    const response = await fetch(
      `${localBase()}/v1/session/${sessionId}/events?format=json`,
    );
    const body = (await response.json()) as {
      events?: AgentEvent[];
      message?: string;
    };
    if (!response.ok) {
      throw new Error(body.message || `Local events returned ${response.status}`);
    }
    const events = (body.events ?? []).filter((event) => event.index > afterEventIndex);
    return { status: "running", events };
  }

  const url = `${hostedEventsUrl(sessionId)}?afterEventIndex=${afterEventIndex}&waitMs=15000`;
  const response = await fetch(url, { headers: aliasHeaders() });
  const body = (await response.json()) as {
    status?: string;
    events?: AgentEvent[];
    message?: string;
  };
  if (!response.ok) {
    throw new Error(body.message || `Hosted events returned ${response.status}`);
  }
  return { status: body.status ?? "running", events: body.events ?? [] };
}

export function replyFromEvents(events: AgentEvent[]): {
  text: string;
  done: boolean;
  failed: string | null;
} {
  let text = "";
  let done = false;
  let failed: string | null = null;
  for (const event of events) {
    if (event.type === "message.appended" && event.data?.text) {
      text += event.data.text;
    }
    if (event.type === "message.completed" && event.data?.text) {
      if (event.data.finishReason !== "tool_call") {
        text = event.data.text;
      }
    }
    if (event.type === "turn.completed") {
      done = true;
      if (event.data?.result) {
        text = event.data.result;
      }
    }
    if (event.type === "turn.failed") {
      done = true;
      failed = event.data?.message || "The analyst turn failed.";
    }
  }
  return { text, done, failed };
}
