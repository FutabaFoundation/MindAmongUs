import { readEvents, replyFromEvents } from "../../../lib/agent";
import { publicError } from "../../../lib/public-error";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("sessionId") ?? "";
  const afterRaw = url.searchParams.get("after") ?? "-1";
  const after = Number(afterRaw);

  if (!Number.isInteger(after) || after < -1) {
    return Response.json({ error: "after must be an integer." }, { status: 400 });
  }

  try {
    const read = await readEvents(sessionId, after);
    const reply = replyFromEvents(read.events);
    const lastIndex =
      read.events.length === 0 ? after : read.events[read.events.length - 1]?.index ?? after;
    return Response.json({
      status: read.status,
      lastIndex,
      text: reply.text,
      done: reply.done,
      failed: reply.failed ? publicError(new Error(reply.failed), "分析没有完成。") : null,
    });
  } catch (error) {
    return Response.json(
      { error: publicError(error, "读取分析失败。") },
      { status: 502 },
    );
  }
}
