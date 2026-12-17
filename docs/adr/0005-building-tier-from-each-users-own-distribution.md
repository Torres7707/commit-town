# Building Tier comes from each GitHub User's own distribution, not fixed thresholds

Spec #1 gave Building Tiers fixed Contribution Count thresholds (0 / 1–2 / 3–5 / 6–9 / 10–19 / 20+). For a GitHub User whose busy days have 1 or 2 contributions, that Town is almost all tier-1 cottages, and the skyline says nothing about which days were busy *for them*. The owner chose (2026-12-17) to rank each day against the same GitHub User's own year instead.

The rule: a Contribution Day with a count of 0 is still a Grass Plot. Take the n Contribution Days in the same Contribution Calendar whose count is above zero. For a day with count c, let `below` be how many of those n days have a count lower than c, and `equal` how many have exactly c. Its midrank percentile is `p = (below + equal / 2) / n`, and its Building Tier is `1 + floor(p × 5)`, capped at 5. Compute it in integers, `min(5, 1 + floor(5 × (2 × below + equal) / (2 × n)))`, so no floating-point rounding can move a day across a tier.

We rejected plain fifths by rank (top 20% → tier 5 and so on, ties sharing a tier) because a flat calendar would come out all tier 1, which is the problem we're fixing. We also rejected keeping the old thresholds as a floor (take the higher of the two tiers): it keeps heavy users' Towns full of landmarks and brings back a second table to tune.

## Consequences

- The tier depends only on the Contribution Calendar, so the same calendar still gives the same Town Layout and byte-identical SVG (ADR-0002).
- Within one Town, a busier day never gets a lower tier than a quieter one, and equal counts always share a tier. Across Towns, tiers are not comparable: 3 contributions can be a landmark in one Town and 30 a tier-2 house in another.
- If every non-zero day has the same count, or only one day has any contributions, those Buildings are all tier 3. A year of zeros is still all grass.
- A large block of days with the same count all lands on one tier, so a Town can have no Buildings of some tier. That is accepted.
- `layoutTown` must see the whole calendar before it can tier any Plot; the tier is no longer a function of one day's count alone.
- This replaces the "Building Tier rule" in spec #1. Don't restore absolute thresholds without a new ADR.
