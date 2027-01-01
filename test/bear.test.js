const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const zlib = require('zlib')

const root = path.resolve(__dirname, '..')
const dist = fs.readFileSync(path.join(root, 'dist/bear.css'), 'utf8')
const config = require(path.join(root, 'bear.config.js'))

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
