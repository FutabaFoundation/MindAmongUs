import { deskMode, startTurn } from "../../../lib/agent";
import { publicError } from "../../../lib/public-error";

const SESSION_KEY = /^[A-Za-z0-9:_-]{8,80}$/;

export async function POST(request: Request) {
  let payload: {
    message?: unknown;
    sessionKey?: unknown;
    sessionId?: unknown;
    continuationToken?: unknown;
  };
  try {
    payload = (await request.json()) as { message?: unknown; sessionKey?: unknown };
  } catch {
    return Response.json({ error: "Send a JSON body." }, { status: 400 });
  }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  const sessionKey =
    typeof payload.sessionKey === "string" ? payload.sessionKey.trim() : "";

  if (message.length === 0 || message.length > 8000) {
    return Response.json({ error: "Message must be 1 to 8000 characters." }, { status: 400 });
  }
  if (!SESSION_KEY.test(sessionKey)) {
    return Response.json({ error: "Session key is invalid." }, { status: 400 });
  }

  const sessionId = typeof payload.sessionId === "string" ? payload.sessionId : "";
  const continuationToken =
    typeof payload.continuationToken === "string" ? payload.continuationToken : "";
  const existing =
    sessionId && continuationToken ? { sessionId, continuationToken } : undefined;

  try {
    const started = await startTurn(message, sessionKey, existing);
    return Response.json({
      sessionId: started.sessionId,
      continuationToken: started.continuationToken,
      mode: started.mode,
      configured: deskMode() !== "unconfigured",
    });
  } catch (error) {
    return Response.json(
      { error: publicError(error, "分析请求没有被接受。") },
      { status: 502 },
    );
  }
}
