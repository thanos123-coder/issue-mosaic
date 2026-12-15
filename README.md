# Issue Mosaic

Find the fewest donor volumes needed to fill a journal run while respecting combined issues, competing copies and remaining gaps.

As a serials librarian, you need issues 2, 3 and 4. One donor offers a bound volume covering 2 and 3, another has 3 and 4, and a third offers all three. Decide which volumes to request while keeping combined issues and unfilled gaps visible.

## Prepare for a donor withdrawal

Each selected donor now has a fallback combination showing changed requests, duplicate copies and newly lost issues. If Complete spring withdraws, East and West still recover three issues with one duplicate. Issue 5 was already unfilled.

Each replacement plan separates duplicates of held issues from extra copies arriving in the same delivery.

![Issue Mosaic offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `replacements` in Results. Find the unavailable volume and compare its replacement plan with the original requests. The request column lists new volumes and the release column lists other requests that can be dropped. Newly lost issues exclude gaps that already existed.

Match replacementRow in replacementOverlaps to replacements. Check donorRows against the original offers to see which volumes bring each extra copy. Names with a pipe, quote, backslash, control character or edge space are quoted in combined donor lists.

The alternatives assume a single withdrawal and allow all uncommitted requests to change. Physical completeness still needs checking. For a held issue, the first incoming copy counts against the shelf and each subsequent copy counts against the delivery.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**West also holds issue five** — West confirms that its volume also includes issue 5. East and West together recover all four missing issues with just one duplicate, issue 3.

Choose **Compare examples** to load the second case and inspect `selection`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Sum the duplicate copy counts across selected volumes. Shared issue IDs appear on every relevant volume, while extra copies count only after earlier holdings or donors.

## Input reference

- **`run`** · Use one unique issue identifier per required number, including year and volume. Set held true for usable local copies. The issue field cannot contain a pipe or leading or trailing whitespace.
  
  Headers — `issue`, `held`
- **`donors`** · Each unique volume identifies a donor item. Its issues field lists the covered identifiers separated by pipes. Expand a combined issue into every number it covers.
  
  Headers — `volume`, `issues`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `selection` · 1 sample rows
- `coverage` · 5 sample rows
- `replacements` · 1 sample rows
- `replacementOverlaps` · 1 sample rows

First row of `replacements` from the included example

```json
{
  "unavailable": "Complete spring",
  "plan": "East | West",
  "volumes": 2,
  "request": "East | West",
  "release": "",
  "recovered": 3,
  "duplicateCopies": 1,
  "newlyLost": "",
  "alreadyUnfilled": "1958-2-5",
  "remainingGaps": "1958-2-5",
  "action": "Retains all previously attainable issues"
}
```

Review selection for requested volumes and unique contributions. The coverage table lists the source copies, overlap and missing numbers. Remove a damaged donor volume and rerun to see whether another combination still completes the run.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv replacements
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace run=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `issue-mosaic --demo`. Remove it with `npm uninstall --global issue-mosaic`.

## Method and limits

Subtract held numbers and compute the union of attainable gaps. Enumerate subsets of up to 18 donor volumes to cover that union with the fewest items. Break ties by fewer duplicate issue copies and then input order. Allow up to 1,000 required numbers. Retain unavailable gaps separately from the optimization.

Condition, completeness of individual pages and cataloging equivalence require physical verification. The plan treats donor volumes as indivisible.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
