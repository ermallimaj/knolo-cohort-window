# How can an unfinished cohort change the ranking?

The exclusive watermark W is the first UTC day with incomplete order data. Use events strictly before W. A seven-day observation window is mature when signup day + 7 is at most W. Without a reliable completeness watermark, postpone the result. The newest event timestamp alone says nothing about missing records.

Freeze each cohort's denominator at the agreed enrollment cutoff. Partition its members into converted, still possible, and closed without conversion. An early buyer in an unfinished window is already converted. Only a nonbuyer with an unfinished window is still possible.

The conversion floor is converted divided by all enrolled. The ceiling adds still possible members to that numerator. Never add early buyers twice. These bounds describe possible final outcomes, not sampling uncertainty. They assume complete, immutable history below W, with no cancellations.

Rank one group strictly ahead only if its floor exceeds the other's ceiling. If endpoints touch, a tie remains possible. When both intervals are identical singletons, report a tie. Otherwise, report the ranking as unresolved. The bounds may establish a winner before all windows close. They cannot establish causation.
