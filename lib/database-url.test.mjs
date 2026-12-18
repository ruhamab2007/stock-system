import assert from "node:assert/strict";
import test from "node:test";
import { resolveDatabaseUrl } from "./database-url.ts";

test("returns undefined when the URL is unset or blank", () => {
  assert.equal(resolveDatabaseUrl({}, "STOCK"), undefined);
  assert.equal(resolveDatabaseUrl({ STOCK_DATABASE_URL: "  " }, "STOCK"), undefined);
});

test("a full URL without split parts is returned untouched", () => {
  const url = "mysql://u:p%40ss@db.example.test:3307/stock";
  assert.equal(resolveDatabaseUrl({ STOCK_DATABASE_URL: url }, "STOCK"), url);
});

test("split parts are composed onto a host-only URL without manual escaping", () => {
  const composed = resolveDatabaseUrl(
    {
      STOCK_DATABASE_URL: "mysql://db.example.test",
      STOCK_DATABASE_PORT: "3307",
      STOCK_DATABASE_USERNAME: "stock user",
      STOCK_DATABASE_PASSWORD: "p@ss:/word#1",
      STOCK_DATABASE_DATABASE: "stock",
    },
    "STOCK",
  );
  const url = new URL(composed);
  assert.equal(url.hostname, "db.example.test");
  assert.equal(url.port, "3307");
  assert.equal(decodeURIComponent(url.username), "stock user");
  assert.equal(decodeURIComponent(url.password), "p@ss:/word#1");
  assert.equal(decodeURIComponent(url.pathname.slice(1)), "stock");
});

test("split parts override the URL's own credentials and a bare host works", () => {
  const composed = resolveDatabaseUrl(
    { STAFF_DATABASE_URL: "central.example.test", STAFF_DATABASE_USERNAME: "ro", STAFF_DATABASE_PASSWORD: "x" },
    "STAFF",
  );
  const url = new URL(composed);
  assert.equal(url.hostname, "central.example.test");
  assert.equal(url.username, "ro");
  assert.equal(url.password, "x");
});

test("prefixes do not leak into each other", () => {
  const env = {
    STOCK_DATABASE_URL: "mysql://h1/stock",
    STAFF_DATABASE_URL: "mysql://h2/staff",
    STAFF_DATABASE_USERNAME: "ro",
  };
  assert.equal(resolveDatabaseUrl(env, "STOCK"), "mysql://h1/stock");
  assert.equal(new URL(resolveDatabaseUrl(env, "STAFF")).username, "ro");
});
