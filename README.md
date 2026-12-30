# Tin Whistle Toolkit

Browser toolkit for learning and practicing the tin whistle: staff / numbered notation / fingering charts, playback, and audio-to-ABC transcription.

**Live demo:** [kyle-ip.github.io/tin-whistle-toolkit](https://kyle-ip.github.io/tin-whistle-toolkit/)

## Features

- Multi-view sheets: staff (abcjs), jianpu (numbered), and hole fingering
- Built-in tune library with beginner-friendly settings
- Daily fundamentals practice and specialty drills for whistle and wooden flute
- Melody playback with count-in and loop selection
- Audio transcription (upload, mic, or tab loopback) with optional LLM revision
- Chinese / English UI

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`).

```bash
npm run build      # output in dist/
npm run preview    # preview the production build
npm run test:unit  # fast tests
```

## Stack

- [Vite](https://vitejs.dev/) multi-page app
- [abcjs](https://github.com/paulrosen/abcjs) for staff notation
- [@spotify/basic-pitch](https://github.com/spotify/basic-pitch), [@audio/pitch-pyin](https://www.npmjs.com/package/@audio/pitch-pyin), [@audio/beat](https://www.npmjs.com/package/@audio/beat) for transcription

Third-party notices for vendored assets live in [`vendor/NOTICE.txt`](vendor/NOTICE.txt).

## Deploy (GitHub Pages)

Pushes to `main` build and deploy via [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

Local Pages-shaped build:

```bash
npm run build:pages
```

Site URL: `https://kyle-ip.github.io/tin-whistle-toolkit/`

## License

[MIT](LICENSE)
