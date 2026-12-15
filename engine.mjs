export const example = {
  run: [
    {
      issue: "1958-2-1",
      held: true,
    },
    {
      issue: "1958-2-2",
      held: false,
    },
    {
      issue: "1958-2-3",
      held: false,
    },
    {
      issue: "1958-2-4",
      held: false,
    },
    {
      issue: "1958-2-5",
      held: false,
    },
  ],
  donors: [
    {
      volume: "East",
      issues: "1958-2-2 | 1958-2-3",
    },
    {
      volume: "West",
      issues: "1958-2-3 | 1958-2-4",
    },
    {
      volume: "Complete spring",
      issues: "1958-2-2 | 1958-2-3 | 1958-2-4",
    },
  ],
};

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function ids(rows, key) {
  const map = new Map();
  for (const row of rows) {
    fields(row, key);
    check(!map.has(row[key]), "Duplicate " + key + " " + row[key]);
    map.set(row[key], row);
  }
  return map;
}

function lookup(map, key, label) {
  check(map.has(key), "Unknown " + label + " " + key);
  return map.get(key);
}

function list(text) {
  if (!text.trim()) return [];
  const parts = text.split("|").map((x) => x.trim());
  check(parts.every(Boolean), "Empty item in pipe-separated list");
  return parts;
}

function fields(row, names) {
  for (const key of names.split(" ")) check(row[key].trim().length > 0, "Enter a nonblank " + key);
}

export function analyze(input) {
  const { run, donors } = input;
  check(donors.length <= 18 && run.length <= 1000, "Limit the search to 18 donors and 1,000 issue numbers");
  ids(donors, "volume");
  ids(run, "issue");
  const bits = new Map();
  for (const [i, r] of run.entries()) {
    check(r.issue === r.issue.trim(), "Issue identifiers cannot contain leading or trailing spaces");
    check(!r.issue.includes("|"), "Issue identifiers cannot contain pipes");
    bits.set(r.issue, r.held ? 0n : 1n << BigInt(i));
  }
  let target = 0n;
  const copies = donors.map((d) => {
    const issues = new Set(list(d.issues));
    check(issues.size, "List the issues in " + d.volume);
    let mask = 0n;
    for (const issue of issues) mask |= lookup(bits, issue, "issue");
    target |= mask;
    return { volume: d.volume, issues, mask };
  });
  // All complete selections recover the same missing numbers. Fewer copies
  // delivered therefore means fewer overlaps, including copies already held.
  const best = minimum(copies, target);
  let labelBudget = 8000000;
  // Keep the original value in the single-volume columns. Quote only ambiguous
  // labels where the output combines several volume names into a line.
  const quoted = new Map(
    donors.map((d) => [
      d.volume,
      /[|"\\\x00-\x1f]/.test(d.volume) || d.volume !== d.volume.trim() ? JSON.stringify(d.volume) : d.volume,
    ]),
  );
  function names(volumes) {
    labelBudget -= volumes.reduce((n, d, i) => n + quoted.get(d.volume).length + (i ? 3 : 0), 0);
    check(labelBudget >= 0, "Donor lists too large. Split this inventory or shorten volume names.");
    return volumes.map((d) => quoted.get(d.volume)).join(" | ");
  }
  const selection = [],
    coverage = [],
    unique = new Map(best.map((x) => [x, []]));
  for (const r of run) {
    const sources = best.filter((d) => d.issues.has(r.issue));
    if (!r.held && sources.length === 1) unique.get(sources[0]).push(r.issue);
    coverage.push({
      ...r,
      sources: names(sources),
      duplicateCopies: Math.max(0, sources.length + Number(r.held) - 1),
      status: r.held ? "Held" : sources.length ? "Recovered" : "Unfilled",
    });
  }
  // Attribute each extra copy once, after existing holdings and earlier donors.
  const received = new Set(run.filter((r) => r.held).map((r) => r.issue));
  const overlap = new Set(coverage.filter((r) => r.duplicateCopies).map((r) => r.issue));
  for (const v of best) {
    const duplicates = [...v.issues].filter((issue) => received.has(issue));
    for (const issue of v.issues) received.add(issue);
    selection.push({
      volume: v.volume,
      issues: [...v.issues].join(" | "),
      overlappingIssues: [...v.issues].filter((issue) => overlap.has(issue)).join(" | "),
      duplicateCopies: duplicates.length,
      duplicatesOnArrival: duplicates.join(" | "),
      uniqueCount: unique.get(v).length,
      uniqueContribution: unique.get(v).join(" | "),
    });
  }
  const already = coverage
    .filter((x) => x.status === "Unfilled")
    .map((x) => x.issue)
    .join(" | ");
  const replacementOverlaps = [];
  const donorRows = new Map(copies.map((d, i) => [d, i + 1]));
  const replacements = best.map((removed, trial) => {
    const others = copies.filter((c) => c !== removed);
    const attainable = others.reduce((v, c) => v | c.mask, 0n);
    const alternative = minimum(others, attainable);
    const newlyLost = [],
      remaining = [];
    let recovered = 0;
    for (const r of run) {
      const suppliers = alternative.filter((d) => d.issues.has(r.issue));
      // Credit the first incoming copy to an existing holding if applicable.
      // Every subsequent delivery is also a duplicate, counted only once.
      const shelfOverlap = Number(r.held && suppliers.length > 0),
        deliveryOverlap = Math.max(0, suppliers.length - 1);
      if (shelfOverlap || deliveryOverlap)
        replacementOverlaps.push({
          replacementRow: trial + 1,
          withdrawnDonorRow: donorRows.get(removed),
          issue: r.issue,
          held: r.held,
          donorRows: suppliers.map((d) => donorRows.get(d)).join(" | "),
          incoming: suppliers.length,
          shelfOverlap,
          deliveryOverlap,
          duplicateCopies: shelfOverlap + deliveryOverlap,
        });
      if (r.held) continue;
      const bit = bits.get(r.issue);
      if (attainable & bit) recovered++;
      else {
        remaining.push(r.issue);
        if (target & bit) newlyLost.push(r.issue);
      }
    }
    return {
      unavailable: removed.volume,
      plan: names(alternative),
      volumes: alternative.length,
      request: names(alternative.filter((c) => !best.includes(c))),
      release: names(best.filter((c) => c !== removed && !alternative.includes(c))),
      recovered,
      duplicateCopies: alternative.reduce((n, c) => n + c.issues.size, 0) - recovered,
      newlyLost: newlyLost.join(" | "),
      alreadyUnfilled: already,
      remainingGaps: remaining.join(" | "),
      action: newlyLost.length ? "Find another source" : "Retains all previously attainable issues",
    };
  });
  return { selection, coverage, replacements, replacementOverlaps };
}

function minimum(copies, target) {
  const suffix = Array(copies.length + 1).fill(0n);
  for (let i = copies.length - 1; i >= 0; i--) suffix[i] = suffix[i + 1] | copies[i].mask;
  let best = null,
    smallest = Infinity;
  const path = [];
  function search(start, left, mask, count) {
    if (count >= smallest || (mask | suffix[start]) !== target) return;
    if (!left) {
      if (mask === target) {
        best = path.slice();
        smallest = count;
      }
      return;
    }
    for (let i = start; i <= copies.length - left; i++) {
      const item = copies[i],
        next = mask | item.mask;
      if (next === mask) continue;
      path.push(item);
      search(i + 1, left - 1, next, count + item.issues.size);
      path.pop();
    }
  }
  for (let n = 0; !best && n <= copies.length; n++) search(0, n, 0n, 0);

  return best;
}
