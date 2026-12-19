import { defineChannel, POST } from "@grok/agent-sdk/channels";
import { z } from "zod";

export default defineChannel({
  routes: [
    POST("/message", {
      description: "Send one desk message to the trade analyst",
      bodySchema: z.object({
        message: z.string().trim().min(1).max(8000),
      }),
      handler: async (_request, { send, waitUntil, body }) => {
        waitUntil(
          send(body.message, {
            title: "Trade desk",
          }),
        );
        return new Response(null, { status: 202 });
      },
    }),
  ],
});
