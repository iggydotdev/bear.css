import { test } from 'node:test'
import assert from 'node:assert'
import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import zlib from 'zlib'
import { fileURLToPath } from 'url'
import config from '../bear.config.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = fs.readFileSync(path.join(root, 'dist/bear.css'), 'utf8')

test('build is reproducible: rebuilding produces identical dist', () => {
  execFileSync(process.execPath, ['src/build.js'], { cwd: root, stdio: 'pipe' })
  const rebuilt = fs.readFileSync(path.join(root, 'dist/bear.css'), 'utf8')
  assert.strictEqual(rebuilt, dist)
})

test('cascade layers declared in Atomic Stack order', () => {
  assert.ok(dist.startsWith('@layer reset,primitives,tokens,properties,compositions;'))
  for (const layer of ['reset', 'primitives', 'tokens', 'properties', 'compositions']) {
    assert.ok(dist.includes(`@layer ${layer}{`), `missing layer ${layer}`)
  }
})

test('every var() reference resolves to a defined custom property', () => {
  const defined = new Set([...dist.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(m => m[1]))
  const used = new Set([...dist.matchAll(/var\((--[a-z0-9-]+)\)/g)].map(m => m[1]))
  const missing = [...used].filter(v => !defined.has(v))
  assert.deepStrictEqual(missing, [], `undefined vars: ${missing.join(', ')}`)
})

test('scale primitives generated from config', () => {
  for (const step of config.scale) {
    assert.ok(dist.includes(`--primitive-${step}:`), `missing --primitive-${step}`)
  }
})

test('grid utilities generated for all configured columns', () => {
  for (let i = 1; i <= config.columns; i++) {
    assert.ok(dist.includes(`.grid-cols-${i}{`), `missing .grid-cols-${i}`)
    assert.ok(dist.includes(`.col-span-${i}{`), `missing .col-span-${i}`)
  }
})

test('responsive + container variants for every breakpoint', () => {
  for (const [name, px] of Object.entries(config.breakpoints)) {
    assert.ok(dist.includes(`@media (min-width:${px / 16}rem)`), `missing @media ${name}`)
    assert.ok(dist.includes(`@container (min-width:${px / 16}rem)`), `missing @container ${name}`)
    assert.ok(dist.includes(`.hidden\\@${name}`), `missing .hidden@${name}`)
    assert.ok(dist.includes(`.hidden\\@c-${name}`), `missing .hidden@c-${name}`)
  }
})

test('dist is minified single line with no comments or imports left', () => {
  assert.ok(!dist.includes('\n'), 'dist should be one line')
  assert.ok(!dist.includes('/*'), 'comments should be stripped')
  assert.ok(!dist.includes('@import'), 'imports should be bundled')
})

test('size budget: dist under 60KB raw and 10KB gzipped', () => {
  assert.ok(Buffer.byteLength(dist) < 60000, `raw ${Buffer.byteLength(dist)}`)
  const gz = zlib.gzipSync(dist).length
  assert.ok(gz < 10000, `gzip ${gz}`)
})

test('accessibility basics present', () => {
  assert.ok(dist.includes('prefers-reduced-motion'), 'reduced motion')
  assert.ok(dist.includes(':focus-visible'), 'focus-visible')
})

test('package metadata sane', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  assert.strictEqual(pkg.main, 'dist/bear.css')
  assert.ok(!pkg.dependencies || Object.keys(pkg.dependencies).length === 0, 'zero dependencies')
})

test('type scale follows config ratio', () => {
  const ratio = config['type-scale-ratio']
  const base = config['type-base'] / 16
  const fmt = v => Number(v.toFixed(3)) + 'rem'
  assert.ok(dist.includes(`--primitive-text-base:${fmt(base)}`))
  assert.ok(dist.includes(`--primitive-text-md:${fmt(base * ratio)}`))
  assert.ok(dist.includes(`--primitive-text-xs:${fmt(base / (ratio * ratio))}`))
})

test('fluid type/space uses clamp()', () => {
  assert.ok((dist.match(/clamp\(/g) || []).length >= 3)
})

test('logical properties used (RTL-safe)', () => {
  assert.ok(/margin-inline|padding-inline|inline-size|block-size|inset-inline/.test(dist))
})

test('balanced braces and parentheses', () => {
  const count = ch => dist.split(ch).length - 1
  assert.strictEqual(count('{'), count('}'))
  assert.strictEqual(count('('), count(')'))
})

test('no duplicate utility class definitions', () => {
  const classes = [...dist.matchAll(/\.([a-z][a-z0-9-]*)\{/g)].map(m => m[1])
  const seen = new Set(), dupes = new Set()
  for (const c of classes) { if (seen.has(c)) dupes.add(c); seen.add(c) }
  assert.deepStrictEqual([...dupes], [], `duplicate classes: ${[...dupes].join(', ')}`)
})

test('dark mode support present', () => {
  assert.ok(dist.includes('prefers-color-scheme'))
})

test('engines requires Node >= 22 (20 is EOL)', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  assert.ok(/>=\s*2[24]/.test(pkg.engines.node), pkg.engines.node)
})

test('package is native ESM', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  assert.strictEqual(pkg.type, 'module')
})
