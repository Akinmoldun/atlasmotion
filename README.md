# Atlas Motion Systems

A multi-page Vite web application featuring interactive WebGL/Three.js product and scenery pipelines, custom GLSL shaders, smooth and native scroll choreography, product pages with live Shopify Storefront integration, research articles, and inquiry forms.

## Routes & Pages

| Route | Source File | Description |
| --- | --- | --- |
| `/` | `index.html` | Flagship landing experience with preloader, WebGL drone hero, 3D motor showcase, thesis, gallery, specs, and build-to-spec CTA |
| `/thesis` | `thesis/index.html` | Engineering thesis and mission narrative |
| `/writing` | `writing/index.html` | Research & engineering index |
| `/writing/atlas-testing` | `writing/atlas-testing/index.html` | Thermal and failure testing study for the Atlas 3115 motor (aliased at `/blog/tested-beyond-the-limit`) |
| `/order` | `order/index.html` | Commercial tray catalog & inquiry flow with slide-over cart drawer |
| `/order/singles` | `order/singles/index.html` | Single-unit storefront catalog |
| `/motors/2207`, `/motors/3115`, `/motors/4112` | `motors/<model>/index.html` | Dedicated motor product pages with KV selector, specs, CAD/datasheet downloads, and single-unit `/single` variants |
| `/actuator-interest` | `actuator-interest/index.html` | Custom actuator specification and interest intake form |
| `/contact` | `contact/index.html` | General and OEM inquiry form |
| `/terms-and-conditions`, `/privacy-policy`, `/returns-and-refunds`, `/shipping-policy` | `<slug>/index.html` | Legal and fulfillment policy pages |

## Architecture & Tech Stack

- **Build & Dev Server (`vite.config.ts`)**: Multi-page Vite build (`rollupOptions.input` across all 20 HTML entrypoints) plus custom `atlas-motion-server` Connect middleware handling:
  - Clean-URL page routing for all routes
  - HTTP `206 Partial Content` byte-range streaming for `/media/motor-test` and `/media/thermal-test`
  - `POST /api/contact` form validation and in-memory inquiry handling
  - `GET /api/ads-eligibility` endpoint
  - `Cache-Control` headers for static models, textures, fonts, images, videos, and bundles
- **WebGL & Animation Engine (`public/_astro/scripts.aeSp2qS9.js`, `public/_astro/orderStorefront.xyaXp9oi.js`)**:
  - Three.js scene graph (`Hero` scenery + volumetric clouds + drone blades, `Engine` 3D motor assembly, `Terrain` contour shader, `Gallery`, `Robot` interactive layer)
  - Custom `.buf` binary geometry and camera frame animation loaders (`public/models/`)
  - GPU-aware adaptive DPR & postprocessing pipeline (automatically scales internal render resolution and skips expensive SMAA/FXAA passes on software WebGL or constrained GPUs)
  - Smooth interpolated desktop wheel/drag scroll (`ScrollManager`) and automatic native scroll (`is-native-scroll`) on mobile touch devices and narrow viewports (`<768px`)
- **Responsive Design (`public/_astro/atlas-testing.DEXDg9hx.css`)**:
  - 24-column fluid grid on desktop (`>=1200px`), clamped tablet typography and grid overrides (`768px–1199.98px`), and 12-column mobile layout (`<768px`)
- **Typography & Media (`public/`)**:
  - `fonts/`: `SuisseIntl` (Book, Regular, Medium `.woff`)
  - `models/`: `.buf` meshes and camera animation paths (`HERO`, `MOTOR`, `CAMERA`, `MOUNTAIN_FG`)
  - `textures/`: Desktop and `_MOBILE.webp` textures for hero clouds, terrain heightmap, gallery photos, motor renders, and robot composite layers
  - `videos/`: Desktop (`video.mp4`) and mobile (`video_MOBILE.mp4`) hero loops + motor/thermal test clips
  - `documents/`: Motor datasheets and technical PDFs

## Directory Structure

```text
atlasmotion/
├── index.html                    # Main landing page
├── 404.html                      # Not-found page
├── vite.config.ts                # Multi-page Vite config + API/media middleware
├── package.json                  # Scripts and project metadata
├── tsconfig.json                 # TypeScript configuration
├── src/
│   └── types.ts                  # Shared API payload & record types
├── public/
│   ├── _astro/                   # Application JS bundles & master stylesheet
│   ├── documents/                # Product datasheets and PDFs
│   ├── fonts/                    # Self-hosted SuisseIntl webfonts
│   ├── images/                   # Editorial, fallback, and motor product imagery
│   ├── meta/                     # OpenGraph / social metadata images
│   ├── models/                   # Binary .buf 3D models and camera tracks
│   ├── textures/                 # WebGL textures (desktop + _MOBILE variants)
│   └── videos/                   # Hero and research video assets
└── <route>/index.html            # Multi-page HTML entrypoints (thesis, order, motors/*, etc.)
```

## Getting Started

Install dependencies (from repository root or this project folder):

```bash
npm install
```

Run the development server on port `3000`:

```bash
npm run dev
```

Typecheck, build for production, and preview the built `dist/` bundle:

```bash
npm run lint
npm run build
npm run preview
```

## Customizing Content & Behavior

- **Copy & Page Markup**: Edit the corresponding HTML route file (e.g. `index.html`, `thesis/index.html`, `motors/3115/index.html`).
- **Styling & Breakpoints**: Adjust tokens or responsive rules in `public/_astro/atlas-testing.DEXDg9hx.css`.
- **Contact & Inquiry Backend**: `POST /api/contact` in `vite.config.ts` currently stores submissions in memory; wire `inquiries.push(...)` to your database, email provider, or CRM webhook for production persistence.
- **Storefront Credentials**: Shopify Storefront configuration (`PUBLIC_SHOPIFY_STORE_DOMAIN`, `PUBLIC_SHOPIFY_STOREFRONT_TOKEN`, `PUBLIC_SHOPIFY_API_VERSION`) is located in `public/_astro/orderStorefront.xyaXp9oi.js`.
