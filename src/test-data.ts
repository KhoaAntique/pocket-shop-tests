import { expect, type APIRequestContext } from '@playwright/test';

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  image: string;
  variants: string[];
  keywords: string[];
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  address: string;
  city: string;
  state: string;
  zip: string;
}

export async function fetchCatalog(request: APIRequestContext): Promise<Product[]> {
  const response = await request.get('api/products');
  expect(response.ok(), `GET api/products failed with status ${response.status()}`).toBe(true);
  const products = (await response.json()) as Product[];
  expect(Array.isArray(products) && products.length > 0, 'Catalog must contain at least one product').toBe(true);
  return products;
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function createShippingAddress(
  overrides: Partial<ShippingAddress> = {},
): ShippingAddress {
  return {
    fullName: 'Alex Rivera',
    email: 'alex.rivera@example.com',
    address: '742 Evergreen Terrace',
    city: 'Austin',
    state: 'TX',
    zip: '78701',
    ...overrides,
  };
}
