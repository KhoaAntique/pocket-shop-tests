# BUG-05: Adding a Second Variant of the Same Product Silently Merges into First Variant's Cart Line

| Field | Value |
| --- | --- |
| **ID** | `BUG-05` |
| **Severity** | High |
| **Priority** | P1 |
| **Environment** | `http://localhost:8080/shop/` (Docker production build) |
| **Status** | Open |
| **Linked Automated Test** | `tests/regression/bug-05-variant-merge-corruption.spec.ts` |

## Summary & Production Impact
When a customer adds two different variants of the same product to their cart (e.g., `Trail Mug` in `Blue` and then `Trail Mug` in `Red`), the backend merges the second item into the existing cart line by `productId` alone instead of `(productId, variant)`. The second variant is silently discarded and the first variant's quantity is incremented instead. In production, shoppers receive the wrong color/size without any warning, leading to fulfillment errors and returns.

## Reproduction Steps
1. Fetch the live catalog via `GET /shop/api/products` and select a product with at least 2 variants (e.g., `Trail Mug` with variants `["Blue", "Red"]`).
2. Add variant 0 (`Blue`, quantity `1`) via UI or `POST /shop/api/cart/items` (`{ "productId": "mug", "variant": "Blue", "quantity": 1 }`).
3. Add variant 1 (`Red`, quantity `1`) via UI or `POST /shop/api/cart/items` (`{ "productId": "mug", "variant": "Red", "quantity": 1 }`).
4. Inspect the cart via `GET /shop/api/cart` or the `Your cart` drawer.

## Expected Result
The cart contains 2 distinct line items for the product: one for `Blue` (qty `1`) and one for `Red` (qty `1`).

## Actual Result
The cart contains only 1 line item (`Blue`, qty `2`); the `Red` variant is silently lost.

## Live Evidence
Observed `GET /shop/api/cart` items array after adding `Trail Mug` (`Blue`, qty `1`) and `Trail Mug` (`Red`, qty `1`):

```json
{
  "product": "Trail Mug",
  "variantsAdded": ["Blue", "Red"],
  "cartItems": [
    {
      "lineId": "7cc0afbc-27c8-42f0-9338-772ef714d11b",
      "productId": "mug",
      "name": "Trail Mug",
      "variant": "Blue",
      "quantity": 2,
      "unitPriceCents": 1999
    }
  ]
}
```
