import { defineHook } from "@grok/agent-sdk/hooks";

export default defineHook({
  events: {
    async "turn.completed"(event, ctx) {
      if (ctx.session.purpose === "eval") {
        return;
      }
      const key = `session:${ctx.session.id}:lastTurn`;
      await ctx.host.kv.put(key, {
        turnId: event.turnId ?? null,
        at: event.at,
        status: "completed",
      });
    },
    async "turn.failed"(event, ctx) {
      if (ctx.session.purpose === "eval") {
        return;
      }
      const key = `session:${ctx.session.id}:lastTurn`;
      await ctx.host.kv.put(key, {
        turnId: event.turnId ?? null,
        at: event.at,
        status: event.data.status ?? "error",
      });
    },
  },
});
