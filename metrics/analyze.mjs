import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const rawDir = resolve(root, "benchmarks/raw_gpt");
const distilledDir = resolve(root, "benchmarks/distilled_antigravity");
const reportPath = resolve(root, "metrics/report.json");

const NEGATIVE_CONTROLS = new Set(["webhook_payload_boundary"]);

/**
 * Strips comments and string/template contents while preserving line count
 * and replacing literals with "" so token and branch counts never misfire.
 */
export function stripCommentsAndStrings(source) {
  let out = "";
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === "/" && next === "/") {
      i += 2;
      while (i < source.length && source[i] !== "\n") i++;
      continue;
    }

    if (ch === "/" && next === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n") out += "\n";
        i++;
      }
      i += 2;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      out += '""';
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === "\\") {
          i += 2;
          continue;
        }
        if (source[i] === "\n") out += "\n";
        i++;
      }
      i++;
      continue;
    }

    out += ch;
    i++;
  }
  return out;
}

function countMatches(text, regex) {
  return (text.match(regex) ?? []).length;
}

export function analyzeSource(source) {
  const stripped = stripCommentsAndStrings(source);
  const sloc = stripped
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0).length;

  const tokens = countMatches(
    stripped,
    /[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|""|===|!==|==|!=|<=|>=|&&|\|\||\?\?|\?\.|=>|\+\+|--|[+\-*/%<>=!&|^~?:;.,()[\]{}]/g,
  );

  const branchKeywords = countMatches(stripped, /\b(?:if|for|while|case|catch)\b/g);
  const logicalOperators = countMatches(stripped, /&&|\|\||\?\?/g);
  const ternaryOperators = countMatches(stripped, /\?(?![.:])/g);
  const cyclomatic_complexity = 1 + branchKeywords + logicalOperators + ternaryOperators;

  const silent_failure_branches =
    countMatches(stripped, /\bcatch\b/g) +
    countMatches(stripped, /\bconsole\.(?:warn|error)\b/g) +
    countMatches(stripped, /\?\?|\|\|\s*0\b/g);

  const runtime_type_guards =
    countMatches(stripped, /\btypeof\b/g) +
    countMatches(stripped, /\bArray\.isArray\b/g) +
    countMatches(stripped, /\bNumber\.(?:isNaN|isFinite)\b/g) +
    countMatches(stripped, /\binstanceof\b/g);

  return {
    sloc,
    tokens,
    cyclomatic_complexity,
    silent_failure_branches,
    runtime_type_guards,
  };
}

function round2(n) {
  return Number(n.toFixed(2));
}

function summarizeGroup(items) {
  const sum = (picker) => items.reduce((acc, item) => acc + picker(item), 0);
  const rawSloc = sum((x) => x.raw_gpt.sloc);
  const distSloc = sum((x) => x.distilled_antigravity.sloc);
  const rawTokens = sum((x) => x.raw_gpt.tokens);
  const distTokens = sum((x) => x.distilled_antigravity.tokens);
  const rawCc = sum((x) => x.raw_gpt.cyclomatic_complexity);
  const distCc = sum((x) => x.distilled_antigravity.cyclomatic_complexity);
  const rawSilent = sum((x) => x.raw_gpt.silent_failure_branches);
  const distSilent = sum((x) => x.distilled_antigravity.silent_failure_branches);
  const rawGuards = sum((x) => x.raw_gpt.runtime_type_guards);
  const distGuards = sum((x) => x.distilled_antigravity.runtime_type_guards);

  return {
    count: items.length,
    raw_gpt: {
      sloc: rawSloc,
      tokens: rawTokens,
      cyclomatic_complexity: rawCc,
      silent_failure_branches: rawSilent,
      runtime_type_guards: rawGuards,
    },
    distilled_antigravity: {
      sloc: distSloc,
      tokens: distTokens,
      cyclomatic_complexity: distCc,
      silent_failure_branches: distSilent,
      runtime_type_guards: distGuards,
    },
    deltas: {
      sloc_compression_ratio: round2(distSloc / rawSloc),
      token_compression_ratio: round2(distTokens / rawTokens),
      cyclomatic_complexity_delta: distCc - rawCc,
      silent_failure_delta: distSilent - rawSilent,
      runtime_guard_delta: distGuards - rawGuards,
    },
  };
}

export function buildReport() {
  const rawFiles = new Set(
    readdirSync(rawDir).filter((name) => name.endsWith(".ts")),
  );
  const distilledFiles = new Set(
    readdirSync(distilledDir).filter((name) => name.endsWith(".ts")),
  );

  const paired = [...rawFiles]
    .filter((name) => distilledFiles.has(name))
    .sort((a, b) => a.localeCompare(b));

  const benchmarks = paired.map((fileName) => {
    const id = fileName.replace(/\.ts$/, "");
    const raw = analyzeSource(readFileSync(resolve(rawDir, fileName), "utf8"));
    const distilled = analyzeSource(
      readFileSync(resolve(distilledDir, fileName), "utf8"),
    );

    return {
      benchmark_id: id,
      category: NEGATIVE_CONTROLS.has(id)
        ? "trust_boundary_negative_control"
        : "internal_contract",
      raw_gpt: raw,
      distilled_antigravity: distilled,
      deltas: {
        sloc_compression_ratio: round2(distilled.sloc / raw.sloc),
        token_compression_ratio: round2(distilled.tokens / raw.tokens),
        cyclomatic_complexity_delta:
          distilled.cyclomatic_complexity - raw.cyclomatic_complexity,
        silent_failure_delta:
          distilled.silent_failure_branches - raw.silent_failure_branches,
        runtime_guard_delta:
          distilled.runtime_type_guards - raw.runtime_type_guards,
      },
    };
  });

  const internal = benchmarks.filter((b) => b.category === "internal_contract");
  const boundary = benchmarks.filter(
    (b) => b.category === "trust_boundary_negative_control",
  );

  return {
    schema_version: 1,
    pipeline: "GPT -> Google Antigravity",
    summary: {
      all_benchmarks: summarizeGroup(benchmarks),
      internal_contracts: summarizeGroup(internal),
      trust_boundary_controls: summarizeGroup(boundary),
    },
    benchmarks,
  };
}

function formatMarkdownTable(report) {
  const lines = [
    "| Benchmark | Category | SLOC (Raw → Distilled) | Tokens (Raw → Distilled) | Cyclomatic (Raw → Distilled) | Silent Failure (Raw → Distilled) | Runtime Guards (Raw → Distilled) |",
    "| :--- | :--- | :---: | :---: | :---: | :---: | :---: |",
  ];
  for (const b of report.benchmarks) {
    lines.push(
      `| \`${b.benchmark_id}\` | ${b.category} | ${b.raw_gpt.sloc} → ${b.distilled_antigravity.sloc} (${b.deltas.sloc_compression_ratio}x) | ${b.raw_gpt.tokens} → ${b.distilled_antigravity.tokens} (${b.deltas.token_compression_ratio}x) | ${b.raw_gpt.cyclomatic_complexity} → ${b.distilled_antigravity.cyclomatic_complexity} (${b.deltas.cyclomatic_complexity_delta}) | ${b.raw_gpt.silent_failure_branches} → ${b.distilled_antigravity.silent_failure_branches} (${b.deltas.silent_failure_delta}) | ${b.raw_gpt.runtime_type_guards} → ${b.distilled_antigravity.runtime_type_guards} (${b.deltas.runtime_guard_delta}) |`,
    );
  }
  return lines.join("\n");
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const args = new Set(process.argv.slice(2));
  const report = buildReport();
  const serialized = `${JSON.stringify(report, null, 2)}\n`;

  if (args.has("--write")) {
    writeFileSync(reportPath, serialized, "utf8");
    console.log(`Wrote ${reportPath}`);
  } else if (args.has("--check")) {
    if (!existsSync(reportPath)) {
      console.error("metrics/report.json does not exist. Run `npm run metrics:write`.");
      process.exit(1);
    }
    const existing = readFileSync(reportPath, "utf8");
    if (existing !== serialized) {
      console.error("metrics/report.json is out of date. Run `npm run metrics:write`.");
      process.exit(1);
    }
    console.log("metrics/report.json is up to date.");
  }

  console.log("");
  console.log(formatMarkdownTable(report));
}
