# Contributing

Thanks for taking an interest in tin-whistle-toolkit.

## Development

```bash
npm install
npm run dev
```

Useful scripts:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Production build |
| `npm run build:pages` | Build with the GitHub Pages base path |
| `npm run test:unit` | Fast unit tests |
| `npm test` | Unit tests plus the longer audio suite |

## Pull requests

1. Keep changes focused — one concern per PR when possible.
2. Run `npm run test:unit` (and `npm test` if you touched transcription / audio).
3. Prefer clear commit messages that explain *why*.

## Project layout

```
src/           App UI, sheet rendering, transcription, LLM helpers
tunes/         Per-tune HTML entry pages (multi-page Vite build)
public/        Static assets copied as-is (models, abcjs, favicon)
vendor/        Bundled fonts and third-party notices
test/          Node test suite
scripts/       Maintenance utilities
```

`examples/` is local-only audio fixtures and is not part of the published tree.
