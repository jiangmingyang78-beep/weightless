# Google Antigravity Fail-Fast Distillation Policy

## Objective
Remove speculative defensive boilerplate from internal modules while preserving strict validation at external trust boundaries.

## Pruning Rules
1. **Eliminate Silent Failure Masking:** Remove `try/catch` blocks that catch errors solely to log and return fallback values (`null`, `0`, `[]`). Allow unexpected errors to propagate.
2. **Eliminate Redundant Invariant Guards:** Inspect all repository call sites. If types and upstream contracts guarantee non-null, valid shapes, strip duplicate runtime checks (`typeof`, `Array.isArray`, `!x`).
3. **Eliminate Speculative Fallback Chains:** Remove `?? default` or clamping (`Math.max(0, x)`) on internal domain values that should never be malformed.
4. **Preserve Trust Boundaries:** NEVER remove input sanitization or schema validation on HTTP handlers, CLI arguments, filesystem reads, or untrusted external API payloads.
