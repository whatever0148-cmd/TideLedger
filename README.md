# TideLedger

![TideLedger daily chart and timing experiments](preview.jpg)

An offline cash flow experiment for students. Nia and Sol each earn $2,400 and owe $2,000. Sol spends half the month below zero while Nia never does. The only difference is when they get paid.

## Open the demo

1. Keep the release files together. Open `index.html` in a current browser. No installation, account, server or network connection is needed.
2. Select day 18 on the chart or use the day arrows. After utilities, Nia has $1,000 and Sol has negative $1,400. Open Daily ledger for the full list.
3. Move Sol from day 21 to day 7. One negative day remains. Move to day 6 and it disappears because payments and bills settle together at close.
4. Choose Swap dates. The gap follows the later payment. Match the dates to merge the ribbons. Reset restores the opening comparison.
5. In Timing model, leave the invoice due on day 5. Switch Agency to Direct. The model replays a different set of delays while the bill dates stay fixed. This is a separate forecast experiment, so changing either ledger slider leaves the model unchanged.

## Ledger assumptions

The unit is a fictional US dollar. Each case begins at zero and lasts 30 days. Rent costs $900 on day 6, software $300 on day 12, utilities $200 on day 18 and materials $600 on day 26. One receipt of $2,400 settles in full. There are no taxes, interest, fees, rejected payments, holidays or intraday ordering. A negative balance represents an arithmetic shortfall. No credit facility is assumed.

A daily close equals cumulative receipts minus cumulative bills. Each consecutive run of closes strictly below zero is one inclusive interval. The minimum opening buffer is the larger of zero and the negative of the lowest close. Adding it lifts every close to at least zero. Any smaller nonnegative amount fails at the lowest close if a gap exists. Curves and ribbon widths are illustrative. Dots and the ledger give the daily data.

## Reproduce the evidence

Use Node.js 22 or newer for the optional checks. No package installation is needed. Run these commands from the release directory.

```sh
node --test model.test.cjs
node evaluate.cjs
node evaluate.cjs --csv > invoices.csv
```

The third command is optional. It exports the exact synthetic sample. Columns are simulated month, route index, due day, paid day and rent day. Route indices 0, 1 and 2 mean Direct, Studio and Agency. No external records or pretrained models are used.

### Data generation and training

`model.js` generates 60 independent fictional cases per simulated month for 30 months. The deterministic 32-bit generator starts at 60817, multiplies by 1664525, adds 1013904223 and takes the low 32 bits. Each draw selects a route, a due day from 3 to 21, a rent day from 4 to 11 and an index in that route's delay list. Selection within each list is uniform. Repeated values change their probability.

| Fictional route | Delay options in days |
|---|---|
| Direct | -2, -1, 0, 0, 0, 1, 2, 4 |
| Studio | -1, 0, 0, 1, 2, 3, 5, 7 |
| Agency | 0, 1, 2, 3, 4, 5, 7, 9 |

A negative delay means early payment. All invoices settle within their own month. Only the generator sees the lists. Training counts observed differences between paid and due dates separately for each route. The fitted model is a conditional empirical distribution. It has no tuned threshold or external weights.

We fit once on months 1 to 24, using 1,440 settled invoices. At the start of each held-out case, the available inputs are route, due date, amounts and bill calendar. The model replays learned delays against that calendar, weighting each by its training frequency. Its outputs are the fraction with any negative close and the average number of negative days. The realised paid day is reserved for scoring.

## Held-out results

Months 25 to 30 contain 360 cases, including 282 with a gap. The monthly rule predicts zero negative days because the total is positive. The due-date rule uses the full bill calendar with punctual settlement. Both give a binary risk of zero or one.

| Method | Brier score | Negative days MAE | Missed gaps | False alarms |
|---|---:|---:|---:|---:|
| Monthly surplus | 0.7833 | 6.67 | 282 | 0 |
| Paid on due date | 0.1306 | 2.08 | 43 | 4 |
| Learned timing | 0.0626 | 1.69 | 17 | 18 |

Brier score averages squared differences between predicted probability and the observed gap indicator. Mean absolute error averages absolute differences in negative-day counts. We count probabilities of 50% or more as positive only for the last two columns. Against punctual settlement, learned timing missed 26 fewer gaps but raised 14 additional false alarms. The mean forecast targets expected duration. A median could perform differently on absolute error.

## Development process

1. Isolate payment timing by holding both monthly totals and the bill calendar fixed. Implement the daily ledger before adding any forecast.
2. Build the chart from the same daily balances as the table. Use paired colours for shared values and print exact interval endpoints outside the graph.
3. Generate invoices, split chronologically and compare against two fixed rules. Independently recompute scores from payment day minus rent day. This shortcut works here because rent is the first bill and the one payment exceeds all bills.
4. Check all 900 ordered payout pairs and all 57 route and due-day combinations. Exercise controls in a local browser at widths of 320, 390, 820, 1024 and 1440 pixels. Refine the ribbon bounds and small-screen labels.

## Limits and risks

This is a synthetic teaching scenario only. The generator deliberately makes payment route informative and keeps its distribution stable. The time split prevents future labels from entering training but cannot demonstrate generalisation to real records. A new route, an unpaid invoice or a shift in settlement speed can invalidate the estimate. One sample does not establish precision. The fictional route names say nothing about actual payment providers.

A false alarm could create unnecessary concern. A missed gap or an intraday debit could leave a reader falsely reassured. Check original terms, settlement order, bank dates, opening cash, fees and all other obligations independently. No real accounts, user outcomes, investment performance or financial recommendations are involved.

## Credits

Muhammad Ahmad set the campaign and design quality goals. OpenAI Codex contributed the concepts, design, development, tests, documentation and demo scenarios. The synthetic data generator, empirical model and SVG graphics were made for TideLedger. The interface uses browser APIs. Node checks use built-in modules. Local screenshot checks used Puppeteer Core and headless Chrome.

[Newsreader](https://github.com/productiontype/Newsreader) by the Newsreader Project Authors is bundled in Latin medium roman and italic from [Fontsource](https://fontsource.org/fonts/newsreader) under the [SIL Open Font License](OFL.txt).

## When does the extra detail hurt?

Run `node stress.cjs`. The due date rule ignores delay history. A stronger comparison gives every payment route the same 1,440 historical delays. The program then swaps Direct and Agency labels on the 360 test invoices, keeping every date, bill and outcome fixed. This deliberately tests what happens when route labels stop describing the same behaviour. Neither model retrains.

| Forecast | Brier score, lower is better | Missed gaps | False alarms |
| --- | ---: | ---: | ---: |
| All delays pooled, either test | 0.0751 | 21 | 24 |
| By route, original labels | 0.0626 | 17 | 18 |
| By route, swapped labels | 0.1074 | 36 | 21 |

The extra detail saved four misses under stable conditions. With the two labels reversed it cost fifteen misses compared with pooling. A real deployment would need to verify the route mapping and check recent errors before trusting that detail. This is a deliberately constructed failure, not an estimate of how frequently payment behaviour changes.
