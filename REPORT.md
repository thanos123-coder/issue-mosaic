# Issue Mosaic

Creative production · Product report · Version 0.2.0 · 15 December 2026

**Find the fewest donor volumes needed to fill a journal run while respecting combined issues, competing copies and remaining gaps.**

## Who would open it

As a serials librarian, you need issues 2, 3 and 4. One donor offers a bound volume covering 2 and 3, another has 3 and 4, and a third offers all three. Decide which volumes to request while keeping combined issues and unfilled gaps visible.

## Prepare for a donor withdrawal

If a selected donor cannot supply a bound volume, which other volumes should the librarian request and which gaps become impossible to fill? Issue Mosaic shows the fewest donors and the unique contribution within that plan. A unique contribution may have several substitutes outside the chosen set.

Each selected donor now has a fallback combination showing changed requests, duplicate copies and newly lost issues.

Select `replacements` in **Results**. Find the unavailable volume and compare its replacement plan with the original requests. The request column lists new volumes and the release column lists other requests that can be dropped. Newly lost issues exclude gaps that already existed.

**Worked example** — If Complete spring withdraws, East and West still recover three issues with one duplicate. Issue 5 was already unfilled.

## Research and comparison

* [Koha serials manual](https://koha-community.org/manual/latest/en/html/serials.html) — Koha records missing issues separately and distinguishes several reasons for absence. A contingency list should preserve issue identifiers and existing gaps when a potential supply changes.

* [Harvard Library serials holdings practice](https://harvardwiki.atlassian.net/wiki/spaces/LibraryBestPractice/pages/58594513/3.%2BSerials%2BHoldings%2BInformation) — The examples show issues published together across volumes and difficulties representing gaps. Treating a listed volume as one indivisible offer keeps coupled numbers together.

Koha supports issue-level receipt and tracking. This planner evaluates combinations of offers before acquisition. A leave-one-out comparison can distinguish a convenient single volume from the only attainable source of a number.

## Design and verification for version 0.2

Add a replacement plan for each selected donor that might withdraw. Show the remaining best combination, new requests, volumes that can be dropped, resulting duplicate copies, newly lost issues and gaps that already existed.

Form the attainable union without the unavailable volume and rerun the exact subset search over remaining offers. Preserve the fewest-volumes objective, duplicate-copy tie break and input-order preference. A held issue does not count as a loss. The worst case is exponential within the existing limit of eighteen donors, so reuse coverage masks and skip branches that cannot cover the remaining issues.

**Check this case** — If Complete spring withdraws, East and West still recover issues 2–4 with one duplicate of issue 3. Issue 5 was already unavailable. In the revised example West alone supplies issue 5, so removing West should flag 5 as newly lost. A complete run needs no contingency rows.

Each alternative assumes one withdrawal before requests are committed. The calculation cannot assess damage, partial runs within a physical volume or multiple withdrawals together.

**Implementation limits** — The alternatives assume a single withdrawal and allow all uncommitted requests to change. Physical completeness still needs checking.

## Follow-up review

Each replacement plan separates duplicates of held issues from extra copies arriving in the same delivery.

Match replacementRow in replacementOverlaps to replacements. Check donorRows against the original offers to see which volumes bring each extra copy. Names with a pipe, quote, backslash, control character or edge space are quoted in combined donor lists.

**Regression case** — When East and West both supply a held issue and a shared missing issue, the fallback has one shelf overlap and two delivery overlaps.

For a held issue, the first incoming copy counts against the shelf and each subsequent copy counts against the delivery.

## Alternate example · West also holds issue five

West confirms that its volume also includes issue 5. East and West together recover all four missing issues with just one duplicate, issue 3.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `selection` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Sum the duplicate copy counts across selected volumes. Shared issue IDs appear on every relevant volume, while extra copies count only after earlier holdings or donors.

## Why build a separate tool

Compare overlapping donor holdings as coverage sets, keeping duplicates and unresolved gaps explicit in the selection.

Try that task with [Koha-Community/Koha](https://github.com/Koha-Community/Koha) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`serial holdings stars:>=1000`](https://github.com/search?type=repositories&q=serial+holdings+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`serial holdings in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=serial+holdings+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`run`** — Use one unique issue identifier per required number, including year and volume. Set held true for usable local copies. The issue field cannot contain a pipe or leading or trailing whitespace.

* **`donors`** — Each unique volume identifies a donor item. Its issues field lists the covered identifiers separated by pipes. Expand a combined issue into every number it covers.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Subtract held numbers and compute the union of attainable gaps. Enumerate subsets of up to 18 donor volumes to cover that union with the fewest items. Break ties by fewer duplicate issue copies and then input order. Allow up to 1,000 required numbers. Retain unavailable gaps separately from the optimization.

## What to do with the result

Review selection for requested volumes and unique contributions. The coverage table lists the source copies, overlap and missing numbers. Remove a damaged donor volume and rerun to see whether another combination still completes the run.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`run`** — `issue` (string), `held` (boolean)

* **`donors`** — `volume` (string), `issues` (string)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`selection`** · 1 → 2 rows. `volume`, `issues`, `overlappingIssues`, `duplicateCopies`, `duplicatesOnArrival`, `uniqueCount`, `uniqueContribution`.

* **`coverage`** · 5 → 5 rows. `issue`, `held`, `sources`, `duplicateCopies`, `status`.

* **`replacements`** · 1 → 2 rows. `unavailable`, `plan`, `volumes`, `request`, `release`, `recovered`, `duplicateCopies`, `newlyLost`, `alreadyUnfilled`, `remainingGaps`, `action`.

* **`replacementOverlaps`** · 1 → 2 rows. `replacementRow`, `withdrawnDonorRow`, `issue`, `held`, `donorRows`, `incoming`, `shelfOverlap`, `deliveryOverlap`, `duplicateCopies`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Condition, completeness of individual pages and cataloging equivalence require physical verification. The plan treats donor volumes as indivisible.

## Acceptance cases

A single complete donor beats two partial donors. A combined number can cover two gaps. An unobtainable number remains missing without preventing selection for the others.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Select one complete donor and preserve an unavailable issue
* Two partial donors expose their overlap
* Minimize duplicates first and then take input order
* No donor needed when no gaps remain
* Unknown issue references are surfaced
* Selection shows shared issues and counts each duplicate only once
* The chosen donor can be replaced without losing a reachable issue
* Withdrawing the sole supplier exposes a newly lost issue
* Every contingency agrees with exhaustive selection over remaining offers
* A fallback separates a duplicate on the shelf from repeated new deliveries
* Bound repeated joins inside the engine before exporting
* A padded issue identifier cannot silently select a different item in a list
* Replacement requests with literal pipe characters cannot look like the other donor pair

## Pilot before broader release

Compare with a previous exchange list. Measure requested volumes, duplicates received and gaps remaining after inspection.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
