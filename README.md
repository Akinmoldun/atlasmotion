# Atlas Motion Systems

I built this website for Atlas Motion Systems to present their line of high-torque BLDC motors and custom actuators for defense and robotics programs, featuring real-time WebGL/Three.js 3D product showcases, adaptive performance scaling across hardware tiers, responsive multi-device layouts, research documentation, and an integrated storefront and inquiry workflow.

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

- **Build & Production Server (`vite.config.ts`)**: Multi-page Vite build (`rollupOptions.input` across all 20 HTML entrypoints) plus custom `atlas-motion-server` Connect middleware handling:
  - Clean-URL page routing for all routes and `404.html` responses for unknown routes
  - Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`)
  - `GET /api/health` readiness check and `GET /api/ads-eligibility`
  - `POST /api/contact` with payload size limits, email validation, and inquiry handling
  - HTTP `206 Partial Content` byte-range video streaming with automatic mobile fallback for hero media
  - `Cache-Control` headers for static models, textures, fonts, images, videos, documents, and bundles
- **WebGL & Animation Engine (`public/_astro/scripts.aeSp2qS9.js`, `public/_astro/orderStorefront.xyaXp9oi.js`)**:
  - Three.js scene graph (`Hero` scenery + volumetric clouds + drone blades, `Engine` 3D motor assembly, `Terrain` contour shader, `Gallery`, `Robot` interactive layer)
  - Two-stage GPU/CPU-aware adaptive performance scaling, visibility pause/resume, and `prefers-reduced-motion` support
  - Smooth interpolated desktop scroll (`ScrollManager`) and native touch scroll (`is-native-scroll`) on touch/narrow viewports
- **Responsive Design (`public/_astro/atlas-testing.DEXDg9hx.css`)**:
  - Adaptive CSS rules supporting narrow mobile (`<390px`), mobile portrait/landscape, tablets (`768px–1199.98px`), short viewports, desktops, and ultrawide (`>=1920px`) displays

## Getting Started & Production

Install dependencies:

```bash
npm install
```

Run the development server on port `3000`:

```bash
npm run dev
```

Typecheck, build for production, and start the production preview server on port `3000`:

```bash
npm run lint
npm run build
npm start
```

## License

This project is licensed under the [MIT License](LICENSE). See the `LICENSE` file for full terms and copyright notice.

---

This person built this,
Akinmoladun Damilare
- GitHub: [https://github.com/Akinmoldun](https://github.com/Akinmoldun)
- GitLab: [https://gitlab.com/Akinmoldun](https://gitlab.com/Akinmoldun)
