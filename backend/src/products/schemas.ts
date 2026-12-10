const sku = { type: 'string', minLength: 1, maxLength: 64, pattern: '^[A-Za-z0-9._-]+$' };
const title = { type: 'string', minLength: 1, maxLength: 255 };
const image = { type: 'string', format: 'uri' };
const price = { type: 'number', minimum: 0 };
const description = { type: ['string', 'null'] };

export const skuParams = {
  type: 'object',
  required: ['sku'],
  properties: { sku: { type: 'string' } },
} as const;

export const createBody = {
  type: 'object',
  required: ['sku', 'title', 'image', 'price'],
  additionalProperties: false,
  properties: { sku, title, image, price, description },
} as const;

export const updateBody = {
  type: 'object',
  minProperties: 1,
  additionalProperties: false,
  properties: { title, image, price, description },
} as const;

export interface CreateProduct {
  sku: string;
  title: string;
  image: string;
  price: number;
  description?: string | null;
}

export type UpdateProduct = Partial<Omit<CreateProduct, 'sku'>>;
