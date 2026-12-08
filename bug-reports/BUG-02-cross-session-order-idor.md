# BUG-02: Cross-Session Order PII Leak via Missing Ownership Check (IDOR)

| Field | Value |
| --- | --- |
| **ID** | `BUG-02` |
| **Severity** | Critical |
| **Priority** | P0 |
| **Environment** | `http://localhost:8080/shop/` (Docker production build) |
| **Status** | Open |
| **Linked Automated Test** | `tests/regression/bug-02-cross-session-order-idor.spec.ts` |

## Summary & Production Impact
`GET /shop/api/orders/:orderId` returns the complete order record—including customer Personally Identifiable Information (full name, email, and full street shipping address)—without verifying that the requesting `pocket_session` owns the order. Any unauthenticated caller or separate user session that obtains or guesses an `orderId` (e.g., from browser history, logs, or shared URLs) can retrieve another customer's PII. This is an Insecure Direct Object Reference (IDOR) vulnerability and a severe privacy/compliance exposure.

## Reproduction Steps
1. In **Session A**, add any product to the cart (`POST /shop/api/cart/items`) and complete checkout (`POST /shop/api/checkout`) using fictional customer shipping details (`Alex Rivera`, `alex.rivera@example.com`, `742 Evergreen Terrace`, `Austin`, `TX`, `78701`).
2. Record the returned `orderId`.
3. Open a completely isolated **Session B** (new HTTP context with no shared cookies).
4. From Session B, send `GET /shop/api/orders/<orderId>`.

## Expected Result
The server rejects cross-session access with `403 Forbidden` or `404 Not Found` and does not expose Session A's order or shipping PII.

## Actual Result
The server responds with `200 OK` and returns Session A's full order details, including all customer shipping PII.

## Live Evidence
Observed response to `GET /shop/api/orders/eb203ec6-9a72-41d7-93a2-5fde52567363` from a fresh, cookie-less Session B:

```json
{
  "status": 200,
  "orderId": "eb203ec6-9a72-41d7-93a2-5fde52567363",
  "shipping": {
    "fullName": "Alex Rivera",
    "email": "alex.rivera@example.com",
    "address": "742 Evergreen Terrace",
    "city": "Austin",
    "state": "TX",
    "zip": "78701"
  }
}
```
