---
description: Use when the user asks for a full trade setup, tape read, expectation gap, or crowd-psychology analysis.
---

# Trade analysis

Load this when the question is about why a market is moving, who is
paying, or which expectation is already in the price.

## Underlying logic

1. Name the instrument, venue if known, and the horizon.
2. Separate the auction from the story. Price moves when aggressive
   flow meets resting liquidity, or when liquidity is pulled.
3. Ask who must trade: forced sellers, hedgers, inventory that is
   offside, or a patient bid.
4. Mark what is inventory and what is information. A crowded book can
   move without new news.
5. State the path that would have to be true for the thesis, not only
   the narrative.

## Expectations

1. Write the consensus in one sentence, using only what the user gave
   or what is obvious from the described tape.
2. Write the less-discussed alternative.
3. Say what is already priced: a gap, a squeeze, a failed break, or a
   quiet grind.
4. Locate the crowd: late longs, late shorts, or balanced two-way flow.
5. Name the psychological trap: chasing, averaging a loser, anchoring
   to the open or the prior high, or confusing a bounce with a change
   in control.

## Expectation gap

The gap is the distance between the priced consensus and the path the
auction can still take. A gap is useful only with an invalidation.

- If consensus and price agree, say the edge is thin.
- If price rejects the consensus path, say who is trapped and where
  they are likely to exit.
- If evidence is missing, list the missing fields from
  `normalize_trade_brief` and stop short of a call.

## Do not

- Invent live prices, positioning, or order-book depth.
- Turn the analysis into an order, a size, or a promise.
- Treat a vivid story as proof of flow.
