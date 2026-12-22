# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

### Static hosting

For Cloudflare Pages, set the build command to `npm run generate` and the build
output directory to `dist`. Nuxt detects Cloudflare Pages and writes its static
output to `dist`; a local build outside Cloudflare normally uses `.output/public`
instead. This generates the resume at `/` and copies the Shot by Shabes site to
`/shot-by-shabes/` with its scripts and images. Publish through the hosting
provider; building locally does not deploy the site.

### Disc Raider

The site serves the self-contained game bundle from
`public/games/disc-raider/Play.html`, so no local drive or game build is needed
on the hosting provider. After changing the game, run `npm run build` in the
latest game workspace (`../DiscRaider-Latest`) and copy the resulting
`Play.html` to that public directory.
Commit the updated public bundle with the site changes. The game page uses Nuxt's
configured base URL, including when generating for a GitHub Pages project path
(set `NUXT_APP_BASE_URL` to that path, such as `/repository-name/`, at build
time). Use `npm run generate` for static hosting.
The included `.nojekyll` file allows GitHub Pages to serve Nuxt's `_nuxt` assets.
