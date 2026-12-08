# BUG-04: Order Confirmation Final Total Displays Subtotal Instead of Order Total

| Field | Value |
| --- | --- |
| **ID** | `BUG-04` |
| **Severity** | High |
| **Priority** | P1 |
| **Environment** | `http://localhost:8080/shop/` (Docker production build) |
| **Status** | Open |
| **Linked Automated Test** | `tests/regression/bug-04-confirmation-final-total.spec.ts` |

## Summary & Production Impact
On the Order Confirmation page (`/shop/orders/:orderId`), the `Final Total` value (`data-testid="confirmation-total"`) renders `subtotalCents` instead of `totalCents`, omitting both shipping fees and coupon discounts. Although the backend calculates and stores the correct `totalCents`, customers see a receipt total that contradicts the checkout total and their actual charge—driving support tickets, chargeback disputes, and loss of trust.

## Reproduction Steps
1. Open `http://localhost:8080/shop/` and navigate to any product priced under `$50` (e.g., `Trail Mug` at `$19.99`).
2. Add quantity `1` to the cart and open the `Your cart` drawer.
3. Apply coupon code `SAVE10` (`-$2.00` discount; `$4.99` shipping; estimated total `$22.98`).
4. Click **Checkout**, fill in valid fictional US shipping details (`Alex Rivera`, `alex.rivera@example.com`, `742 Evergreen Terrace`, `Austin`, `TX`, `78701`), and click **Place order**.
5. On `/shop/orders/:orderId`, compare the displayed `Final Total` (`data-testid="confirmation-total"`) against `Subtotal - Discount + Shipping` and against `totalCents` from `GET /shop/api/orders/:orderId`.

## Expected Result
`data-testid="confirmation-total"` displays `$22.98` (`$19.99 - $2.00 + $4.99`), matching `totalCents: 2298`.

## Actual Result
`data-testid="confirmation-total"` displays `$19.99` (the raw `subtotalCents: 1999`), ignoring both the `-$2.00` discount and `+$4.99` shipping fee.

## Live Evidence
Observed UI text vs. live order API payload for order `904c645f-e7dd-4c49-84b7-d545ecb0cb43`:

```json
{
  "uiConfirmationTotal": "$19.99",
  "apiOrderTotals": {
    "coupon": { "code": "SAVE10" },
    "subtotalCents": 1999,
    "discountCents": 200,
    "shippingCents": 499,
    "totalCents": 2298
  }
}
```
