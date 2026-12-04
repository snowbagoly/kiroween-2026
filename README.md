# Night Shift

A telegraph operator horror game played with Morse code, at a lone relay station on the marsh in 1903. Made for Kiroween 2026.

## Setup

### What you need

- [Node.js](https://nodejs.org) 22 or newer (npm comes with it). Check with `node -v`.
- A modern browser: Chrome, Edge, Firefox or Safari, on a computer or a phone.
- Python 3 is optional. It is only used below to serve the page locally.

The game has no runtime dependencies and no server side. The only dev dependency is [fast-check](https://github.com/dubzzz/fast-check), used by the tests.

### 1. Get the code

```sh
git clone https://github.com/snowbagoly/kiroween-2026.git
cd kiroween-2026
```

### 2. Install

```sh
npm install
```

This only installs the test library. It takes a few seconds.

### 3. Build

```sh
npm run build
```

The build bundles the code, styles and fonts into one self-contained file, `dist/index.html`. Run it again after every change to `src/`.

### 4. Play

The easiest way is to open the file straight in your browser:

```sh
open dist/index.html        # macOS
xdg-open dist/index.html    # Linux
start dist\index.html       # Windows
```

Or serve it on a local address, which is closer to how a website behaves:

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Then go to http://localhost:8080. Stop the server with Ctrl+C.

The game needs no network. It plays sound, so turn your volume on. Browsers only start sound after a click or key press, so the first click on the start screen also turns the sound on.

### 5. First run

- Pick **Night Shift** (the horror game) or **Day Shift** (a calm version with no scares).
- Hold and release **Space** to tap Morse on the key. On a phone, tap the key on the screen instead.
- The game offers a short tutorial when you start. It shows the rest.
- **Options** has Reduce flashing and Captions.
- **Kiroween Judge** on the start screen (or `?judge=1`; not on phones, where the panel would not fit) opens a small panel: jump to any chapter of the story, let the game key a message for you, make a mistake to watch a life go, or bring on the deep night. Lives still fall, but the last one holds. Nothing is saved.

### Play on a phone

Serve the game as in step 4, but bind to your network so the phone can reach it:

```sh
python3 -m http.server 8080 --bind 0.0.0.0 --directory dist
```

Then open `http://<your-computer's-IP>:8080` on the phone (same Wi-Fi).

### Troubleshooting

- **No sound:** click once on the page, and check that the tab is not muted.
- **`npm` not found:** install Node.js, then open a new terminal.
- **Old version after a change:** run `npm run build` again and reload the page.

## Tests

```sh
npm test
```

This runs the unit tests and the property-based tests (fast-check) with Node's own test runner. No browser is needed. At the end you should see a summary with `# fail 0`.

## Screenshots (optional)

```sh
npm run shots
```

This needs Google Chrome. If it is not in the usual place, set `CHROME` to the Chrome binary first.

## Project layout

- `src/` game source
- `test/` unit and property-based tests
- `fonts/` bundled fonts, each with its licence file
- `build.mjs` builds `dist/index.html`
- `docs/` and `.kiro/` specs, design, tasks and hooks

## Credits

Some of the strange telegrams use phrases from [The New General and Mining Telegraph Code](https://archive.org/details/generalminingnew00morerich) (C. Algernon Moreing and Thomas Neal, 9th edition, American Code Company, New York, 1905), via the Internet Archive.
