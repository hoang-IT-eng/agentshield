# AgentShield Landing Page (Cloudflare Pages)

Static React + TypeScript + Tailwind CSS v4 front-end for **AgentShield**, paired with the Python **Live Security Lab** on Streamlit Community Cloud.

## 1. Configure `LIVE_LAB_URL`

Before deploying, replace the placeholder URL in [`src/config.ts`](src/config.ts) with your deployed Streamlit Cloud URL:

```ts
export const LIVE_LAB_URL = 'https://your-agentshield-lab.streamlit.app';
```

## 2. Local Development & Build

```bash
cd landing
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs production bundle to landing/dist/
npm run preview  # preview dist/ locally
```

## 3. Deploy to Cloudflare Pages

1. Connect `hoang-IT-eng/agentshield` in **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Set the build configuration:
   - **Framework preset**: `Vite` (or `None`)
   - **Root directory**: `landing`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. Deploy! Static sample attack files under `public/samples/` are served with `Content-Disposition: attachment` via [`public/_headers`](public/_headers) so visitors can download them directly and upload them to the Streamlit Live Lab.
