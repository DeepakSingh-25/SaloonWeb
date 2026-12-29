# Deploying Roselle to Vercel

This repository contains the Angular frontend. The ASP.NET Core API is in the
sibling `beauty-studio-api` project and must be deployed separately, with access
to its PostgreSQL database and required production configuration.

## Vercel settings

1. Import the frontend repository with its root directory set to this folder.
2. Use the committed `vercel.json`: Angular framework, `npm run build`, and
   output directory `dist/roselle/browser`.
3. Set `BACKEND_URL` in Vercel's environment variables for each environment that
   needs the API (Production and, if used, Preview). Set it to the deployed API's
   HTTPS origin, such as `https://api.your-domain.com`, without a trailing slash
   or `/api` suffix. This example is not an actual deployed backend.
4. Redeploy after configuring the environment variable.

The API route runs before the static-file and Angular page fallback routes.
Requests for `/api/content`, products, services, uploaded images, bookings, and
admin endpoints are forwarded to the same paths on the backend. Browsers continue
using same-origin requests, including admin session cookies. Direct page visits
and refreshes such as `/services` and `/admin/login` serve the Angular application.

`proxy.conf.json` is only used by the local Angular development server. Vercel
cannot use `127.0.0.1:5107`, `localhost`, or a private LAN address to reach the
backend on your computer. Setting `BACKEND_URL` does not deploy the backend.
Without a reachable backend, the frontend build can succeed while live content,
catalogues, bookings, and admin features remain unavailable.

## Backend prerequisites

- A reachable HTTPS API with its PostgreSQL connection and admin configuration
  provided through the backend hosting service's environment/secret settings.
- Persistent storage for ASP.NET Core data-protection keys.
- Correct HTTPS/forwarded-header configuration at the backend's hosting proxy.
  The existing admin endpoints require HTTPS for non-local requests.
- Keep database credentials and admin secrets out of this frontend repository
  and its browser build.

## Verify after deployment

- `/` and a refreshed `/services` load the application.
- `/api/content` returns HTTP 200 with JSON, not Angular HTML.
- `/api/services` and `/api/products` return JSON arrays.
- An uploaded image URL under `/api/images/` loads.
- Admin sign-in, verification, and an authenticated read work through the
  Vercel domain. Do not test by creating real customer bookings or orders.

Reference: https://vercel.com/docs/project-configuration/vercel-json
