# Everbloom · The Midnight Garden

An interactive short film for Mampuiiii. Open the envelope to enter a moonlit meadow. Particles gather into lilies, wildflowers open in waves across the field, and modeled blossoms trace the dedication. The original instrumental score swells during the pullback and settles as the heart takes shape.

## Run on Windows

Double-click `START-EVERBLOOM.bat`. It checks Node.js, installs the locked dependencies when needed, starts Vite, and opens its local URL. Use Node.js 22.12 or newer.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run build
npm.cmd run preview
```

Run the development server or the production preview in its own terminal. Vite prints its LAN URL for testing a phone on the same network. On macOS or Linux use `npm` in place of `npm.cmd`.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds on pushes to `main` and publishes `dist/`. The repository's Pages source is GitHub Actions. Relative paths support the `/puii/` subpath.

## Personalize the gift

Change the recipient, pacing, palette, and bouquet arrangement in [src/config.ts](src/config.ts). Update the static title in [index.html](index.html) when you change the recipient. The original score plays by default. To use an authorized recording, place it under `public/audio/` and set the source, start and end offsets, fades, and volume in the soundtrack configuration. The official release reference is [Ka Lo Nghak Reng Ang Che by Triau Trackx](https://music.apple.com/us/song/1538738166).

The public build uses the original instrumental, with its strongest chord placed as the floral dedication completes and a quiet close near 1:40. For private preview in the Vite development server, place the local MP3 at `.qa/local-track.mp3` and open the invitation with `?soundtrack=local`. This cue starts at 3:31.50 and plays through the file's natural ending. The ignored preview directory stays outside the production build.

## Credits

The procedural point and wireframe staging was inspired by [Kenzamn/lily](https://github.com/Kenzamn/lily). The original models, environment, particles, envelope, and score were made for Everbloom. Reference photographs informed the lily details. The lunar frame is from [NASA Scientific Visualization Studio](https://svs.gsfc.nasa.gov/5415/). See [public/licenses](public/licenses) for asset and dependency notices.
