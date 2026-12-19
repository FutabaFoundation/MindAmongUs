import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  name: "trade-analyst",
  description:
    "Analyzes a trade or tape by underlying market logic and expectation psychology. Analysis only; no order routing.",
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
});
