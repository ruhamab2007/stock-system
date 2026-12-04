import assert from "node:assert/strict";
import test from "node:test";
import { currentFiscalYear } from "./fiscal-year.ts";

test("uses the current fiscal year before the October boundary in Bangkok", () => {
  assert.equal(currentFiscalYear(new Date("2026-09-30T16:59:59.999Z")), 2569);
});

test("starts the next fiscal year at October 1 in Bangkok", () => {
  assert.equal(currentFiscalYear(new Date("2026-09-30T17:00:00.000Z")), 2570);
});
