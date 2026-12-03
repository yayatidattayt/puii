# Everbloom Â· The Midnight Garden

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

Change the recipient, pacing, palette, and bouquet arrangement in [src/config.ts](src/config.ts). Update the static title in [index.html](index.html) when you change the recipient. Opening the envelope plays an excerpt of Ka Lo Nghak Reng Ang Che from 3:31.72 to the recording’s natural ending at 5:11.25, with a 1.8-second fade-in and a four-second fade-out. The original score is available as a fallback if media playback fails.

## Credits

The procedural point and wireframe staging was inspired by [Kenzamn/lily](https://github.com/Kenzamn/lily). The original models, environment, particles, envelope, and score were made for Everbloom. Reference photographs informed the lily details. The lunar frame is from [NASA Scientific Visualization Studio](https://svs.gsfc.nasa.gov/5415/). See [public/licenses](public/licenses) for asset and dependency notices.

### Private Mampui Edition

The local edit uses Gnat Lalrinchhana's Mampui from 1:42.20 to the natural ending at 3:24.57. Sangtea Ronald is credited as songwriter and recording rights holder.

Build the private version with `npx vite build --mode mampui --outDir .qa/mampui-preview`. Place the edited excerpt at `.qa/mampui-preview/audio/mampui.mp3` after building, then run `npx vite preview --outDir .qa/mampui-preview --host 127.0.0.1`. The normal build and the GitHub Pages workflow use the public soundtrack. Keep the new recording in the ignored preview directory pending redistribution permission.
