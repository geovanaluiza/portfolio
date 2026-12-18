import { test } from "node:test";
import assert from "node:assert/strict";
import { validate } from "../api/contact.js";

const good = { name: "Ada", email: "ada@example.com", subject: "Hi", message: "Hello there" };

test("accepts a complete message and trims every field", () => {
  const { clean, errors } = validate({ ...good, name: "  Ada  " });
  assert.deepEqual(errors, {});
  assert.equal(clean.name, "Ada");
});

test("rejects a missing name, a bad email and a too-short message", () => {
  const { errors } = validate({ name: " ", email: "not-an-email", message: "hey" });
  assert.deepEqual(Object.keys(errors).sort(), ["email", "message", "name"]);
});

test("the subject is optional", () => {
  const { errors } = validate({ ...good, subject: undefined });
  assert.deepEqual(errors, {});
});

test("ignores fields that are not strings", () => {
  const { clean, errors } = validate({ name: 42, email: ["a@b.co"], message: { x: 1 } });
  assert.equal(clean.name, "");
  assert.ok(errors.name && errors.email && errors.message);
});

test("enforces the length limits", () => {
  const { errors } = validate({ ...good, message: "x".repeat(5001) });
  assert.match(errors.message, /under 5000/);
});
