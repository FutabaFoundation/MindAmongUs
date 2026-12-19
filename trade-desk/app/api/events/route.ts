import { requireIdentity } from "../../../cursor/identity";
import { readEvents, replyFromEvents } from "../../../lib/agent";
import {
  callerKey,
  ownedSession,
  privateJson,
  takeEventRead,
} from "../../../lib/desk-state";
import { publicError } from "../../../lib/public-error";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return identity;
  }

  const url = new URL(request.url);
  const sessionId = url.searchParams.get("sessionId") ?? "";
  const afterRaw = url.searchParams.get("after") ?? "-1";
  const after = Number(afterRaw);

  if (!Number.isInteger(after) || after < -1) {
    return privateJson({ error: "after must be an integer." }, 400);
  }

  const owner = callerKey(identity.sub, identity.stage);
  if (!takeEventRead(owner)) {
    return privateJson({ error: "读取太频繁，请稍后再试。" }, 429);
  }
  if (!ownedSession(owner, sessionId)) {
    return privateJson({ error: "这次会话无效，请刷新页面后再试。" }, 404);
  }

  try {
    const read = await readEvents(sessionId, after);
    const reply = replyFromEvents(read.events);
    const lastIndex =
      read.events.length === 0 ? after : (read.events[read.events.length - 1]?.index ?? after);
    return privateJson({
      status: read.status,
      lastIndex,
      text: reply.text,
      done: reply.done,
      failed: reply.failed ? publicError(new Error(reply.failed), "分析没有完成。") : null,
    });
  } catch (error) {
    return privateJson({ error: publicError(error, "读取分析失败。") }, 502);
  }
}
