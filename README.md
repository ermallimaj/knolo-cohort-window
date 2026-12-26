# The missing week

Which signup group converted more buyers within seven days? A dashboard showing 50% versus 25% makes the choice look easy. Three members of the second group still have five days to buy.

Open [index.html](index.html) locally and move the cutoff from day 8 to day 13. The page works offline. All eight trials are fictional.

![Two cohorts viewed at day 8. Group A is fixed at 50 percent. Group B could still finish anywhere from 25 to 100 percent.](preview.png)

## Where the answer changes

| History complete before | Group A | Group B | Supported conclusion |
| --- | --- | --- | --- |
| Day 8 | 2 of 4 | 1 to 4 of 4 | Either group can finish ahead |
| Day 10 | 2 of 4 | 2 to 4 of 4 | B can tie or win |
| Day 13 | 2 of 4 | 3 of 4 | B finishes 25 percentage points ahead |

One boundary matters twice. A purchase on day 7 falls outside a trial that began on day 0. The same day counts for a trial that began on day 6.

An analyst can use the [window definition](notes/window.md), [ranking rule](notes/watermark.md) and [counterexample](notes/example.md) as a small retrieval set. Ask the agent for the earliest defensible conclusion. Require the cutoff, both denominators and the possible range for each group. A complete order history up to the stated cutoff and fixed enrollment are assumptions. The ranges describe possible outcomes. They say nothing about statistical significance or causality.

## Reproduce the calculation

Node 22 runs these commands without installing anything.

```sh
node cohorts.mjs 8
node cohorts.mjs 13
node --test cohorts.test.mjs
```

Pass a second argument for your own JSON file in the shape of [trials.json](trials.json). Use two groups, unique trial identifiers, complete enrollment and integer UTC day numbers. The floor and ceiling in the JSON are counts over the reported total. The calculator ignores later orders. The offline illustration uses only the built-in example.

The tests construct two histories that look identical through day 7 and end with opposite winners. They also enumerate possible completions for 3,025 pairs of small group states and compare the resulting rankings to the rule.

## Verify the Knolo evidence

This is a Lane 3 entry for [the Knolo challenge](https://github.com/HiveForensics-AI/knolo-core/issues/294). The [image](evidence/cohorts.v5) contains just the three original notes. View the [pin](evidence/pin.json), [redacted receipt](evidence/receipt.json), [verification](evidence/verify.txt) and [citation](evidence/cite.txt).

```text
sha256     be37b8b1b199ddc7bab7b074711bba46a676fd8fe9df16da939e0da017b1c93d
stateRoot  sha256-9ffabaa622d0e127e6850e59fd305038a32f9cdf0984b0df7d3824ea3b45917e
```

With Node 22 and npm, install the pinned packages once. The replay then runs locally.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run proof
```

The replay builds a new V5 image in a temporary directory, checks its pin, mounts it in the read-only MCP server and runs `knolo_search` for `exclusive watermark unfinished cohort ceiling`. It reads the returned object with `knolo_get` and checks two passages against the rule. It then exports a redacted receipt and verifies and cites both the fresh and archived queries. The two receipts can differ in time and ID. The image must match exactly.

For just the archived receipt, use the installed CLI directly.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify evidence/receipt.json --pack evidence/cohorts.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite evidence/receipt.json --pack evidence/cohorts.v5
```

The receipt checks which object a query returned under the included policy. The separate tests check the arithmetic. Neither establishes whether a real order occurred.

## Authorship and license

An AI coding agent produced and tested this example with the entrant's authorization. The entrant stands behind the submission and approved release under [Apache-2.0](LICENSE).
