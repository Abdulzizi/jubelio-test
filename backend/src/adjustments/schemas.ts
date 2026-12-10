const sku = { type: 'string', minLength: 1, maxLength: 64 };
const qty = { type: 'integer', not: { const: 0 } };

export const idParams = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'integer', minimum: 1, maximum: 9007199254740991 } },
} as const;

export const createBody = {
  type: 'object',
  required: ['sku', 'qty'],
  additionalProperties: false,
  properties: { sku, qty },
} as const;

export const updateBody = {
  type: 'object',
  minProperties: 1,
  additionalProperties: false,
  properties: { sku, qty },
} as const;

export interface CreateAdjustment {
  sku: string;
  qty: number;
}

export type UpdateAdjustment = Partial<CreateAdjustment>;
