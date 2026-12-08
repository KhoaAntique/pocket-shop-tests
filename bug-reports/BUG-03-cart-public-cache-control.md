# BUG-03: Session-Scoped Cart Endpoint Returns Public Cache-Control Header

| Field | Value |
| --- | --- |
| **ID** | `BUG-03` |
| **Severity** | Critical |
| **Priority** | P0 |
| **Environment** | `http://localhost:8080/shop/` (Docker production build) |
| **Status** | Open |
| **Linked Automated Test** | N/A (API response-header defect; live-verified against `GET /shop/api/cart`) |

## Summary & Production Impact
`GET /shop/api/cart` returns `Cache-Control: public, max-age=3600` without a `Vary: Cookie` header. Because cart state is private and tied to the user's `pocket_session` cookie, marking this response publicly cacheable for 1 hour instructs CDNs, reverse proxies, and shared corporate caches to store one shopper's cart and serve it to other shoppers. It also causes stale cart data in browsers after cart mutations.

## Reproduction Steps
1. Send `GET /shop/api/cart` against `http://localhost:8080/shop/` (with or without an active `pocket_session` cookie).
2. Inspect the HTTP response status and caching headers (`Cache-Control`, `Vary`).

## Expected Result
Session-specific cart responses should disable shared caching with `Cache-Control: no-store` (or `private, no-cache, no-store, must-revalidate`).

## Actual Result
The server returns `200 OK` with `Cache-Control: public, max-age=3600` and no `Vary` header.

## Live Evidence
Observed response metadata from `GET http://localhost:8080/shop/api/cart`:

```json
{
  "status": 200,
  "cache-control": "public, max-age=3600",
  "vary": null
}
```
