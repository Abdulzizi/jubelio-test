export const pageQuery = {
  type: 'object',
  properties: {
    page: { type: 'integer', minimum: 1, default: 1 },
    limit: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
  },
} as const;

export type PageQuery = { page: number; limit: number };

export const paged = <T>(data: T[], q: PageQuery, total: number) => ({ data, page: q.page, limit: q.limit, total });
