# SofiavSdabg

[![Tests](https://github.com/slatinasda/sofiav-sdabg/actions/workflows/tests.yml/badge.svg)](https://github.com/slatinasda/sofiav-sdabg/actions/workflows/tests.yml)

Website of the Seventh-day Adventist Church in Sofia - Slatina.

## Requirements

- Node.js (see `.nvmrc`)
- Chromium for Playwright, required by the production build

## Installation

```
npm ci
npx playwright install chromium
```

Blog posts live in a separate, public repository:

https://github.com/slatinasda/sofiav-sdabg-blogposts

To include posts locally, clone that repository into a `blog-content` folder in the project root:

```
git clone https://github.com/slatinasda/sofiav-sdabg-blogposts blog-content
```

The build reads posts from `blog-content/posts`. Without a `blog-content` checkout, the blog builds empty.

## Development server

```
npm start
```

Open `http://localhost:4200/` for Bulgarian and `http://localhost:4200/en/` for English. Open pages auto-reload when the localized production watch build finishes.

`npm start` serves both locales, so the language switcher works locally. For a faster single-locale Angular dev server, use `npm run dev:ng` (`/` for BG) or `npx ng serve --configuration en` (`/` for EN).

To serve an existing `dist/` build without rebuilding or watching, run `npm run preview`.

## Production build

```
npm run build
```

The build writes static files to `dist/sofiav-sdabg/browser`. Site-wide production settings live in `src/site.config.json` and can be overridden at build time with environment variables. Nginx serves the output using `nginx/default.conf`.

## Running from Docker

The Dockerfile builds the Angular app and serves it with nginx.

```
docker build -t sofiav-sdabg .
docker run -it --rm -p 8080:80 sofiav-sdabg
```

Open `http://localhost:8080/` for Bulgarian and `http://localhost:8080/en/` for English.
