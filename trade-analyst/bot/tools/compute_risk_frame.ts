import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

function round(value: number): number {
  return Math.round(value * 1e8) / 1e8;
}

export default defineTool({
  description:
    "Compute risk, reward, and R multiple from numeric entry, stop, and target. Call only when the user supplied those prices. Do not invent levels.",
  effect: "read",
  inputSchema: z.object({
    side: z.enum(["long", "short"]),
    entry: z.number(),
    stop: z.number(),
    target: z.number(),
    size: z.number().positive().optional(),
  }),
  async execute({ side, entry, stop, target, size }) {
    const errors: string[] = [];
    if (side === "long") {
      if (!(stop < entry)) errors.push("long stop must be below entry");
      if (!(target > entry)) errors.push("long target must be above entry");
    } else {
      if (!(stop > entry)) errors.push("short stop must be above entry");
      if (!(target < entry)) errors.push("short target must be below entry");
    }

    const riskPerUnit = Math.abs(entry - stop);
    const rewardPerUnit = Math.abs(target - entry);
    if (riskPerUnit === 0) {
      errors.push("entry and stop must differ");
    }

    if (errors.length > 0) {
      return {
        ok: false,
        side,
        entry,
        stop,
        target,
        errors,
      };
    }

    const rMultiple = rewardPerUnit / riskPerUnit;
    return {
      ok: true,
      side,
      entry,
      stop,
      target,
      riskPerUnit: round(riskPerUnit),
      rewardPerUnit: round(rewardPerUnit),
      rMultiple: round(rMultiple),
      size: size ?? null,
      riskAmount: size === undefined ? null : round(riskPerUnit * size),
      rewardAmount: size === undefined ? null : round(rewardPerUnit * size),
    };
  },
});
