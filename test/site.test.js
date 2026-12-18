// Every page's internal links, images, scripts and stylesheets must point at a real file,
// so a renamed image or page can't ship as a broken link.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const pages = fs.readdirSync(pub, { recursive: true }).filter((f) => f.endsWith(".html"));

function resolves(ref, page) {
  const clean = ref.split("#")[0].split("?")[0];
  if (!clean) return true; // same-page anchor
  const target = clean.startsWith("/") ? path.join(pub, clean) : path.join(pub, path.dirname(page), clean);
  if (clean === "/" || clean.endsWith("/")) return fs.existsSync(path.join(target, "index.html"));
  return fs.existsSync(target) || fs.existsSync(target + ".html");
}

for (const page of pages) {
  test(`${page}: every internal reference exists`, () => {
    const html = fs.readFileSync(path.join(pub, page), "utf8");
    const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1])
      .filter((r) => !/^(https?:|mailto:|data:|#)/.test(r));
    const missing = refs.filter((r) => !resolves(r, page));
    assert.deepEqual(missing, []);
  });

  test(`${page}: has a title, a description and a language`, () => {
    const html = fs.readFileSync(path.join(pub, page), "utf8");
    assert.match(html, /<html lang="en">/);
    assert.match(html, /<title>[^<]+<\/title>/);
    if (page !== "404.html" && page !== "admin.html") assert.match(html, /<meta name="description"/);
  });

  test(`${page}: every image has alt text`, () => {
    const html = fs.readFileSync(path.join(pub, page), "utf8");
    const noAlt = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter((t) => !/\salt="[^"]*"/.test(t));
    assert.deepEqual(noAlt, []);
  });
}

test("the same-page anchors on the home page all have a target", () => {
  const html = fs.readFileSync(path.join(pub, "index.html"), "utf8");
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const anchors = [...html.matchAll(/\shref="#([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(anchors.filter((a) => !ids.has(a)), []);
});

test("other pages link to home-page sections that exist", () => {
  const home = fs.readFileSync(path.join(pub, "index.html"), "utf8");
  const ids = new Set([...home.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const page of pages) {
    const html = fs.readFileSync(path.join(pub, page), "utf8");
    const bad = [...html.matchAll(/href="\/#([^"]+)"/g)].map((m) => m[1]).filter((a) => !ids.has(a));
    assert.deepEqual(bad, [], page);
  }
});
