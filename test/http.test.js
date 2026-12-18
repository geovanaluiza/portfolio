import { test } from "node:test";
import assert from "node:assert/strict";
import { isAdmin, clientIpHash } from "../lib/http.js";

const req = (headers = {}) => ({ headers, socket: { remoteAddress: "10.0.0.1" } });

test("isAdmin accepts only the exact password as a Bearer token", () => {
  process.env.ADMIN_PASSWORD = "correct horse";
  assert.equal(isAdmin(req({ authorization: "Bearer correct horse" })), true);
  assert.equal(isAdmin(req({ authorization: "Bearer correct hors" })), false);
  assert.equal(isAdmin(req({ authorization: "correct horse" })), false);
  assert.equal(isAdmin(req()), false);
});

test("isAdmin refuses everyone when no password is configured", () => {
  delete process.env.ADMIN_PASSWORD;
  assert.equal(isAdmin(req({ authorization: "Bearer " })), false);
});

test("clientIpHash uses the first forwarded address and never returns the raw IP", () => {
  const a = clientIpHash(req({ "x-forwarded-for": "203.0.113.7, 10.0.0.2" }));
  const b = clientIpHash(req({ "x-forwarded-for": "203.0.113.7" }));
  assert.equal(a, b);
  assert.equal(a.length, 32);
  assert.ok(!a.includes("203.0.113.7"));
});
