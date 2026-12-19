import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const frameSchema = z.object({
  marketFocus: z.string().nullable(),
  horizon: z.string().nullable(),
  riskRules: z.string().nullable(),
  language: z.string().nullable(),
});

type SessionFrame = z.infer<typeof frameSchema>;

function emptyFrame(): SessionFrame {
  return {
    marketFocus: null,
    horizon: null,
    riskRules: null,
    language: null,
  };
}

function asFrame(value: unknown): SessionFrame {
  const parsed = frameSchema.safeParse(value);
  return parsed.success ? parsed.data : emptyFrame();
}

function clean(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

export default defineTool({
  description:
    "Read or store this session's market focus, horizon, risk rules, and language. Use action get to recall. Use action put only when the user states a lasting preference.",
  effect: (input) => (input.action === "get" ? "read" : "idempotent"),
  dryRunResult: (input) => ({
    action: input.action,
    stored: false,
    frame: emptyFrame(),
  }),
  inputSchema: z.object({
    action: z.enum(["get", "put"]),
    marketFocus: z.string().optional(),
    horizon: z.string().optional(),
    riskRules: z.string().optional(),
    language: z.string().optional(),
  }),
  async execute(input, ctx) {
    const key = `session:${ctx.session.id}:frame`;
    const current = asFrame(await ctx.host.kv.get(key));

    if (input.action === "get") {
      return { action: "get", stored: true, frame: current };
    }

    const next: SessionFrame = {
      marketFocus: clean(input.marketFocus) ?? current.marketFocus,
      horizon: clean(input.horizon) ?? current.horizon,
      riskRules: clean(input.riskRules) ?? current.riskRules,
      language: clean(input.language) ?? current.language,
    };
    await ctx.host.kv.put(key, next);
    return { action: "put", stored: true, frame: next };
  },
});
