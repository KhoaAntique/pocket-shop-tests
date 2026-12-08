# BUG-06: Production `.cart-backdrop` Overlay Blocks Top Cart Drawer Controls

| Field | Value |
| --- | --- |
| **ID** | `BUG-06` |
| **Severity** | High |
| **Priority** | P1 |
| **Environment** | `http://localhost:8080/shop/` (Docker production build) |
| **Status** | Open |
| **Linked Automated Test** | `tests/happy-path/cart-and-coupon.spec.ts` (`allows removing cart line #1 normally inside the cart drawer`) |

## Summary & Production Impact
In the production Docker build, `.cart-backdrop` is styled with `z-index: 120` and `height: 180px`, placing it *above* `.cart-drawer` (`z-index: 110`) across the top `0–180px` of the viewport. As a result, clicking the drawer's `Close cart` (`×`) button or the first cart line item's `Remove` button (and top controls within `y: 0–180px`) is intercepted by `.cart-backdrop`, closing the cart instead of removing or editing line #1. Shoppers with a single item in their cart cannot remove it via mouse/touch click.

## Reproduction Steps
1. Open `http://localhost:8080/shop/` and navigate to any product page (e.g., `products/trail-mug`).
2. Click **Add to cart**, then click **Open cart, 1 items** to open the `Your cart` drawer.
3. Attempt to click the **Remove** button for the first cart line item (`Remove Trail Mug, Blue`) or the header **×** (`Close cart`) button inside the drawer.

## Expected Result
`.cart-drawer` stacks above `.cart-backdrop` (`z-index` higher than backdrop), allowing normal pointer interaction with the drawer's close button and cart line #1 controls.

## Actual Result
`.cart-backdrop` (`z-index: 120`, `y: 0..180px`) sits above `.cart-drawer` (`z-index: 110`) and intercepts pointer events on both the `Close cart` button (`y: 14.59..51.39px`) and cart line #1's `Remove` button (`y: 113.72..130.52px`).

## Live Evidence
Observed computed styles, bounding boxes (1280×720 viewport), and Playwright pointer-interception error:

```json
{
  "backdrop": {
    "zIndex": "120",
    "height": "180px",
    "rect": { "x": 0, "y": 0, "width": 1280, "height": 180 }
  },
  "drawer": {
    "zIndex": "110"
  },
  "closeBtn": { "y": 14.59, "bottom": 51.39 },
  "removeLine1": { "y": 113.72, "bottom": 130.52 }
}
```

```text
TimeoutError: locator.click: Timeout 3000ms exceeded.
  - waiting for getByRole('dialog', { name: 'Your cart' }).getByRole('button', { name: 'Remove Trail Mug, Blue' })
  - <button tabindex="-1" class="cart-backdrop" aria-label="Close cart"></button> intercepts pointer events
```
