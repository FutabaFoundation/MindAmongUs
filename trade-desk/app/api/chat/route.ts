import { requireIdentity } from "../../../cursor/identity";
import { deskMode, startTurn } from "../../../lib/agent";
import {
  callerKey,
  hostedSessionKey,
  ownedSession,
  privateJson,
  rememberSession,
  takeChatTurn,
} from "../../../lib/desk-state";
import { publicError } from "../../../lib/public-error";

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return identity;
  }

  let payload: { message?: unknown; sessionId?: unknown };
  try {
    payload = (await request.json()) as { message?: unknown; sessionId?: unknown };
  } catch {
    return privateJson({ error: "Send a JSON body." }, 400);
  }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  if (message.length === 0 || message.length > 8000) {
    return privateJson({ error: "Message must be 1 to 8000 characters." }, 400);
  }

  const owner = callerKey(identity.sub, identity.stage);
  if (!takeChatTurn(owner)) {
    return privateJson({ error: "提问太频繁，请稍后再试。" }, 429);
  }

  const requestedSession =
    typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
  const existingRecord = requestedSession ? ownedSession(owner, requestedSession) : null;
  if (requestedSession && !existingRecord) {
    return privateJson({ error: "这次会话无效，请刷新页面后再试。" }, 404);
  }

  try {
    const started = await startTurn(
      message,
      hostedSessionKey(identity.sub, identity.stage),
      existingRecord
        ? {
            sessionId: requestedSession,
            continuationToken: existingRecord.continuationToken ?? "",
          }
        : undefined,
    );
    rememberSession(owner, started.sessionId, started.continuationToken);
    return privateJson({
      sessionId: started.sessionId,
      mode: started.mode,
      configured: deskMode() !== "unconfigured",
    });
  } catch (error) {
    return privateJson({ error: publicError(error, "分析请求没有被接受。") }, 502);
  }
}
