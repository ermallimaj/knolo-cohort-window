# When does a signup count as converted?

This example counts first purchases during seven UTC days. A signup on day s opens an interval [s, s + 7). Include purchases on the signup day. The last eligible day is s + 6. A purchase on s + 7 belongs outside the interval. An earlier purchase cannot be evidence of a later signup converting. Here the day numbers are already UTC buckets. Use timestamps instead for a rolling 168-hour metric.

One trial identifier enters the denominator once. Count at most one conversion for that identifier, even after multiple orders or duplicated events. An order without a known trial cannot supply a conversion. Stop the comparison if a trial identifier is reused across groups.

These rules are a fictional metric contract. Verify that the business wants calendar days and a single signup per trial before reuse.
