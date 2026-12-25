---
name: tdd-mutation-protocol
description: >-
  Use this skill when writing Red-First unit/integration tests in tests/ or
  proving non-vacuous test coverage using anti-vacuity mutation testing on
  Node 24 native TypeScript stripping.
---

# Red-First TDD & Anti-Vacuity Mutation Protocol

This repository executes TypeScript test suites directly via **Node 24 native TypeScript stripping** (`node:test` + `node:assert/strict`) with zero external test framework dependencies.

## 1. Red-First Procedure (`tdd-tester`)
1. Import the real target module from `src/` (e.g., `../src/services/financialMath.ts`). Never duplicate calculation logic inside tests or replace domain logic with static mocks.
2. Write focused `test('<descriptive case name>', () => { ... })` blocks including:
   - Happy-path quantitative verification with exact expected values.
   - Negative controls (null/missing inputs, zero/negative denominators, missing ISO 4217 codes, unauthorized/revoked state, unverified external URLs).
3. Run the targeted suite and capture the **Red** failure before handing to the builder:
   ```powershell
   node --test tests/<file>.test.ts
   ```
4. Confirm the failure message matches the exact missing invariant (not a syntax or import typo).

## 2. Anti-Vacuity Mutation Procedure
Register a deterministic guard-weakening mutation in `ai-team/mutation-catalog.json`:
```json
{
  "id": "MUT-EXAMPLE-GUARD",
  "description": "Briefly explain what guard is weakened",
  "targetFile": "src/services/example.ts",
  "search": "exact unique original snippet",
  "replace": "mutated snippet that breaks the invariant",
  "testFile": "tests/example.test.ts"
}
```
- The `search` string must occur **exactly once** in `targetFile`.
- Run the isolated mutation probe (operates strictly inside `os.tmpdir()`; never modifies the working tree):
  ```powershell
  npm run ai:mutate
  ```
- **Pass condition:** Every mutation in `ai-team/mutation-catalog.json` MUST be **KILLED** (the targeted test file exits non-zero). If a mutation survives (exit code `0`), the test is vacuous and must be strengthened.

## 3. Raise-Only Test Floor Ratchet
When adding new passing tests, raise `minRequiredTests` (and `minTraceabilityRows` when adding traceability rows) in `ai-team/metric-floors.json`. Never lower any floor value without an approved ADR override under `docs/adr/`.

## Validation
Run `npm test` and `npm run ai:mutate` and verify exit code `0` with zero surviving mutations.
