import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, example } from "./engine.mjs";

test("Select one complete donor and preserve an unavailable issue", () => {
  const input = structuredClone(example);
  const r = analyze(input);
  assert.deepEqual(
    r.selection.map((s) => s.volume),
    ["Complete spring"],
  );
  assert.equal(r.selection[0].uniqueCount, 3);
  assert.equal(r.coverage.at(-1).status, "Unfilled");
});

test("Two partial donors expose their overlap", () => {
  const input = structuredClone(example);
  input.donors.pop();
  const r = analyze(input);
  assert.equal(r.selection.length, 2);
  assert.equal(r.coverage[2].duplicateCopies, 1);
  assert.equal(r.selection[0].uniqueContribution, "1958-2-2");
});

test("Minimize duplicates first and then take input order", () => {
  const input = structuredClone(example);
  input.donors.unshift({ volume: "Excess", issues: "1958-2-1 | " + input.donors[2].issues });
  input.donors.push({ ...input.donors.at(-1), volume: "Later" });
  assert.equal(analyze(input).selection[0].volume, "Complete spring");
});

test("No donor needed when no gaps remain", () => {
  const input = structuredClone(example);
  input.run.forEach((r) => (r.held = true));
  assert.deepEqual(analyze(input).selection, []);
});

test("Unknown issue references are surfaced", () => {
  const input = structuredClone(example);
  input.donors[0].issues = "Unknown";
  assert.throws(() => analyze(input), /Unknown issue/);
});

test("Selection shows shared issues and counts each duplicate only once", () => {
  const x = structuredClone(example);
  x.donors[1].issues += " | 1958-2-5";
  const { selection, coverage } = analyze(x);
  assert.deepEqual(
    selection.map((r) => r.overlappingIssues),
    ["1958-2-3", "1958-2-3"],
  );
  assert.deepEqual(
    selection.map((r) => r.duplicateCopies),
    [0, 1],
  );
  assert.equal(selection[1].duplicatesOnArrival, "1958-2-3");
  assert.equal(
    coverage.reduce((n, r) => n + r.duplicateCopies, 0),
    1,
  );
});

test("The chosen donor can be replaced without losing a reachable issue", () => {
  const [r] = analyze(example).replacements;
  assert.deepEqual(
    [r.unavailable, r.request, r.recovered, r.duplicateCopies, r.newlyLost, r.alreadyUnfilled],
    ["Complete spring", "East | West", 3, 1, "", "1958-2-5"],
  );
});
test("Withdrawing the sole supplier exposes a newly lost issue", () => {
  const x = structuredClone(example);
  x.donors[1].issues += " | 1958-2-5";
  const r = analyze(x).replacements.find((v) => v.unavailable === "West");
  assert.deepEqual(
    [r.plan, r.newlyLost, r.alreadyUnfilled, r.release],
    ["Complete spring", "1958-2-5", "", "East"],
  );
  x.run.forEach((q) => (q.held = true));
  assert.deepEqual(analyze(x).replacements, []);
});
test("Every contingency agrees with exhaustive selection over remaining offers", () => {
  for (let trial = 1; trial <= 30; trial++) {
    const run = Array.from({ length: 6 }, (_, i) => ({ issue: String(i), held: i === 0 }));
    const donors = Array.from({ length: 6 }, (_, i) => ({
      volume: "V" + i,
      issues: run
        .filter((_, j) => ((trial + 3 * i + 1) * (i + j + 3) + j) % 7 < 3 || j === i)
        .map((x) => x.issue)
        .join(" | "),
    }));
    for (const r of analyze({ run, donors }).replacements) {
      const pool = donors.filter((d) => d.volume !== r.unavailable),
        options = [];
      for (let m = 0; m < 2 ** pool.length; m++) {
        const subset = pool.filter((_, i) => m & (1 << i)),
          ids = subset.flatMap((d) => d.issues.split(" | "));
        const gained = new Set(ids.filter((id) => id !== "0")).size;
        options.push({
          n: subset.length,
          gained,
          d: ids.length - gained,
          plan: subset.map((d) => d.volume).join(" | "),
        });
      }
      options.sort((a, b) => b.gained - a.gained || a.n - b.n || a.d - b.d || a.plan.localeCompare(b.plan));
      const top = options[0];
      assert.deepEqual(
        [r.recovered, r.volumes, r.duplicateCopies, r.plan],
        [top.gained, top.n, top.d, top.plan],
      );
    }
  }
});

test("A fallback separates a duplicate on the shelf from repeated new deliveries", () => {
  const x = structuredClone(example);
  for (const d of x.donors.slice(0, 2)) d.issues += " | " + x.run[0].issue;
  const r = analyze(x);
  assert.deepEqual(
    r.replacementOverlaps.map((q) => [q.issue, q.shelfOverlap, q.deliveryOverlap, q.donorRows]),
    [
      ["1958-2-1", 1, 1, "1 | 2"],
      ["1958-2-3", 0, 1, "1 | 2"],
    ],
  );
  assert.equal(
    r.replacements[0].duplicateCopies,
    r.replacementOverlaps.reduce((n, q) => n + q.duplicateCopies, 0),
  );
});
test("Bound repeated joins inside the engine before exporting", () => {
  const array = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)),
    longText = "a".repeat(20000);
  const x = {
    run: array(218, (j) => ({ issue: "I" + j, held: j < 200 })),
    donors: array(18, (j) => ({
      volume: longText.slice(2) + String(j).padStart(2, "0"),
      issues: [...array(200, (k) => "I" + k), "I" + (200 + j)].join("|"),
    })),
  };
  assert.throws(() => analyze(x), /too large|split|excessive|limit/i);
});

test("a padded issue identifier cannot silently select a different item in a list", () => {
  const x = structuredClone(example);
  x.run[1].issue = x.run[0].issue + " ";
  assert.throws(() => analyze(x), /spaces/);
});

test("replacement requests with literal pipe characters cannot look like the other donor pair", () => {
  const run = ["1", "2"].map((issue) => ({ issue, held: false }));
  const main = { volume: "Main", issues: "1|2" };
  const first = [
    { volume: "A | B", issues: "1" },
    { volume: "C", issues: "2" },
  ];
  const second = [
    { volume: "A", issues: "1" },
    { volume: "B | C", issues: "2" },
  ];
  const plans = [
    [...first, ...second],
    [...second, ...first],
  ].map((tail) => analyze({ run, donors: [main, ...tail] }).replacements[0]);
  assert.deepEqual(
    plans.map((r) => r.plan),
    ['"A | B" | C', 'A | "B | C"'],
  );
  assert.ok(plans.every((r) => r.plan === r.request && r.volumes === 2));
});
