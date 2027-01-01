# Changelog

## 0.2.0 — 2027-01-02

First public release.

- Test suite (node:test, zero dependencies): reproducible build, cascade
  layer order, every `var()` reference resolves, config-generated scale /
  grid / responsive + container variants, minification, size budget
  (<60KB raw, <10KB gzipped), accessibility basics.
- CI on GitHub Actions (Node 18/20/22): build, test, and verify the
  committed `dist/bear.css` matches a fresh build.
- `npm test` script.

## 0.1.0

Initial version: Atomic Stack (raw → primitives → tokens → properties →
compositions), zero-dependency compiler, single-file dist with cascade
layers, logical properties, fluid type/space scales, container queries.
