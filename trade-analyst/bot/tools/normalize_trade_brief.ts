import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const sideSchema = z.enum(["long", "short", "flat", "unknown"]);

function clean(value: string | undefined): string | null {
  if (value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export default defineTool({
  description:
    "Normalize a trade or tape brief into fixed fields and list what is still missing. Call this before analyzing a described setup. This tool does not judge the trade.",
  effect: "read",
  inputSchema: z.object({
    instrument: z.string().optional(),
    market: z.string().optional(),
    side: sideSchema.optional(),
    timeframe: z.string().optional(),
    thesis: z.string().optional(),
    evidence: z.array(z.string()).optional(),
    invalidation: z.string().optional(),
    consensus: z.string().optional(),
    crowding: z.string().optional(),
  }),
  async execute(input) {
    const evidence = (input.evidence ?? [])
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    const brief = {
      instrument: clean(input.instrument),
      market: clean(input.market),
      side: input.side ?? "unknown",
      timeframe: clean(input.timeframe),
      thesis: clean(input.thesis),
      evidence,
      invalidation: clean(input.invalidation),
      consensus: clean(input.consensus),
      crowding: clean(input.crowding),
    };

    const missing: string[] = [];
    if (brief.instrument === null) missing.push("instrument");
    if (brief.thesis === null) missing.push("thesis");
    if (brief.invalidation === null) missing.push("invalidation");
    if (brief.timeframe === null) missing.push("timeframe");

    return {
      brief,
      missing,
      readyForAnalysis: missing.length === 0,
    };
  },
});
