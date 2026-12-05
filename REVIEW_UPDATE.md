# SkyBuddy update

Source changes: snow particles and ground tint, darker night sky and lower celestial objects, context-loss pause/resume, consistent frontend saved-place matching with backend, GPS preserves current tab, umbrella/UV labels, garden quest wording, opaque navigation, vendor chunk configuration, gitignore. Existing production CORS, cookie and auth rate-limit configuration retained.

Validation: all JSX files parsed successfully; place matching smoke checks passed; all four backend tests passed using deterministic mocked upstream weather/geocoding in the integration test (real local HTTP and SQLite). Live upstream calls were unavailable. Production build could not run because the supplied Windows dependencies lack Linux native Rollup and the package cache is incomplete. Browser/mobile visual QA and chunk-size measurement remain outstanding. Snow and moon positioning need visual verification. No claim of production readiness.

## Run on Windows
Extract into a new folder, open terminal in that folder, run `npm run install:all`, `npm test`, `npm run build`, `npm start`. Open http://localhost:3001. Existing account data and .env were intentionally excluded; keep original project and database backed up. For public hosting configure CLIENT_ORIGIN to the public HTTPS origin, COOKIE_SECURE=true, and DATABASE_PATH on persistent storage. Use Node 22 or newer. Do not commit secrets or database files.
