# Kuntal Paul — Cosmic Portfolio Deployment

100% self-contained 3D WebGL portfolio for **Kuntal Paul** (`github.com/helplessThor`). Zero external models, audio, or image dependencies.

---

## 1-Command Deploy: Cloudflare Pages (Recommended)

```bash
npm run build && npx wrangler pages deploy dist --project-name=kuntal-paul
```

- SPA fallback is preconfigured via `public/_redirects` and `wrangler.toml`.
- Free tier includes unlimited bandwidth and global edge caching.

## 1-Command Deploy: Vercel

```bash
npx vercel --prod
```

- SPA rewrites are preconfigured via `vercel.json`.

---

## Local Development & Verification

```bash
npm install
npm run dev        # Local Vite dev server
npm run typecheck  # Strict TypeScript check
npm run build      # Production bundle -> dist/
npm run preview    # Local preview of production dist/
```

## Customizing Links & Profile Data

All owner metadata and social portal URLs (`email`, `linkedin`, `github`, `instagram`) are isolated at the top of [`src/data/cosmosData.ts`](src/data/cosmosData.ts) inside `OWNER_PROFILE`.
