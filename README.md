# bear.css

Bear (or Bare) CSS framework. Same philosophy as b0nes: simple and easy to understand in a day.

## The Atomic Stack

- Level 0 — RAW VALUES   (pure numbers, unitless, meaningless alone)
- Level 1 — PRIMITIVES   (raw values given units and meaning)
- Level 2 — TOKENS       (primitives given semantic names)
- Level 3 — PROPERTIES   (tokens applied to CSS properties)
- Level 4 — COMPOSITIONS (properties that combine intentionally)

Each level only ever references the level below it. Properties never hardcode
a primitive directly, compositions never hardcode a property value directly.
Change a token, everything built on it updates — that's the whole point.

## Structure

```
├── bear.config.js               ← global framework configuration
├── src/
│   ├── bear.css                 ← entry point, just @imports
│   ├── reset.css
│   ├── primitives/
│   │   ├── index.css            ← entry, just @imports
│   │   ├── scale.css            ← auto-generated
│   │   ├── type.css             ← auto-generated
│   │   └── colors.css
│   ├── tokens/
│   │   └── tokens.css
│   ├── composition/
│   │   └── composition.css
│   └── properties/
│       ├── index.css            ← entry, just @imports
│       ├── space.css
│       ├── layout.css
│       └── responsive.css       ← auto-generated (@media and @container)
├── dist/
│   └── bear.css                 ← the one <link> file, generated
└── package.json
```

## Configuration

The framework is driven by a single JavaScript configuration file: `bear.config.js`. 

```javascript
module.exports = {
  "scale": [0, 1, 2, 3, 4, 6, 8, 12, 16, 24, 32],
  "base-unit": 4,
  "type-scale-ratio": 1.25,
  "type-base": 16,
  "breakpoints": { "s": 480, "m": 768, "l": 1024, "xl": 1280 }
};
```

## Build

```bash
npm run build
```

The zero-dependency compiler (`src/build.js`) will:
1. Dynamically generate the primitive scales (`scale.css`, `type.css`) from your config.
2. Dynamically generate BOTH `@media` (`\@s`) and `@container` (`\@c-s`) responsive query variants for your defined breakpoints.
3. Bundle and minify everything into `dist/bear.css`.

Link that one file in your HTML — `src/` is never shipped to a browser.
## Install

```bash
npm install bear.css
```

Or vendor the single file — that's the point:

```html
<link rel="stylesheet" href="bear.css">
```

Docs, class reference and playground: https://iggydotdev.github.io/bear.css/

## How it compares

| | bear.css | Tailwind v4 | UnoCSS | Open Props |
|---|---|---|---|---|
| Dependencies | 0 | build tooling | build tooling | 0 |
| Build step to consume | none — one CSS file | yes (JIT) | yes (on-demand) | none |
| Size (gzipped) | 8.6 KB whole framework | ~3–10 KB used utilities | ~3–10 KB used utilities | ~20 KB tokens |
| Model | Atomic Stack: raw → primitives → tokens → properties → compositions | flat utilities | flat utilities via presets | tokens only, no utilities |
| Theming | change a token, everything updates | config/CSS vars | presets | custom properties |
| Understand it in a day | yes — that's the design goal | no | no | yes |

bear.css ships the whole framework in one auditable file. No purge step,
no missing-class surprises between dev and prod, cache it once.
