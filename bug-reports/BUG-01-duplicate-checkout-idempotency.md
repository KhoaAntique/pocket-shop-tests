# BUG-01: Duplicate Orders Created on Concurrent Checkout Requests with Same Idempotency Key

| Field | Value |
| --- | --- |
| **ID** | `BUG-01` |
| **Severity** | Critical |
| **Priority** | P0 |
| **Environment** | `http://localhost:8080/shop/` (Docker production build) |
| **Status** | Open |
| **Linked Automated Test** | `tests/regression/bug-01-duplicate-checkout-idempotency.spec.ts` |

## Summary & Production Impact
`POST /shop/api/checkout` accepts an `idempotencyKey` in the request payload but does not enforce idempotency on the server. When two concurrent checkout requests arrive within the server's ~600ms processing window (for example, from a user double-clicking "Place order" during the client's 100ms submit-lock delay, or from a network retry), the server creates two distinct orders for the same cart. In production, this causes duplicate customer charges, duplicate fulfillment, and inventory distortion.

## Reproduction Steps
1. Start a fresh session against `http://localhost:8080/shop/` and fetch any product via `GET /shop/api/products`.
2. Add an item to the cart via `POST /shop/api/cart/items` (e.g., `{ "productId": "mug", "variant": "Blue", "quantity": 2 }`).
3. Send two concurrent `POST /shop/api/checkout` requests in parallel (`Promise.all`) using the same session cookie, valid fictional shipping details (`Alex Rivera`, `alex.rivera@example.com`, `742 Evergreen Terrace`, `Austin`, `TX`, `78701`), and the exact same `idempotencyKey` (e.g., `"repro-idem-key-001"`).
4. Inspect both HTTP status codes and returned `orderId` values.

## Expected Result
At most one order is created for a given `idempotencyKey`. The second concurrent request should either return the same `orderId` as the first request or reject with a conflict/in-progress status (`409` / `400`).

## Actual Result
Both concurrent requests succeed with `201 Created` and create two distinct orders with different `orderId`s for the same cart contents and totals.

## Live Evidence
Observed response summary from two concurrent `POST /shop/api/checkout` calls with `idempotencyKey: "repro-idem-key-001"`:

```json
{
  "statuses": [201, 201],
  "order1": {
    "orderId": "eb203ec6-9a72-41d7-93a2-5fde52567363",
    "subtotalCents": 3998,
    "shippingCents": 499,
    "totalCents": 4497,
    "createdAt": "2026-12-08T02:01:49.610Z"
  },
  "order2": {
    "orderId": "f2928136-6fe9-4157-ae04-58e2ed060a9e",
    "subtotalCents": 3998,
    "shippingCents": 499,
    "totalCents": 4497,
    "createdAt": "2026-12-08T02:01:49.615Z"
  }
}
```
