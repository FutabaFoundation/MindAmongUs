import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description:
    "A numeric long setup is normalized and the risk frame is computed.",
  async test(t) {
    await t.send(
      [
        "Analyze this fictional long in EXAMPLE.",
        "Timeframe: this session.",
        "Thesis: the lift to 102 failed and late buyers are offside.",
        "Invalidation: acceptance back above 102.",
        "Consensus: breakout continuation.",
        "Entry 100.5, stop 99.8, target 101.6, size 10.",
        "Use the brief and risk tools. Do not invent other prices.",
      ].join(" "),
    );
    t.succeeded();
    t.calledTool("normalize_trade_brief");
    t.calledTool("compute_risk_frame");
    t.notCalledTool("echo");
  },
});
