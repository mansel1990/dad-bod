import { z, type ZodError, type ZodTypeAny } from 'zod';
import { syncTables, type Column, type SyncTableName } from '../../shared/syncTables.js';
import { HttpError } from './errors.js';

export const passwordAuthSchema = z.object({
  mode: z.enum(['signin', 'signup']),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,30}$/, 'Username: 3–30 letters, numbers, dots, dashes or underscores'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(200),
});

export const patchMeSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    program_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  })
  .refine((v) => v.name !== undefined || v.program_start !== undefined, 'nothing to update');

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const isoTime = z.string().datetime({ offset: true });

function columnSchema(col: Column): ZodTypeAny {
  let base: ZodTypeAny;
  switch (col.type) {
    case 'uuid': base = z.string().uuid(); break;
    case 'text': base = z.string().max(4000); break;
    case 'date': base = isoDate; break;
    case 'timestamptz': base = isoTime; break;
    case 'int': {
      let n = z.number().int();
      if (col.min !== undefined) n = n.min(col.min);
      if (col.max !== undefined) n = n.max(col.max);
      base = n;
      break;
    }
    case 'real': {
      let n = z.number().finite();
      if (col.min !== undefined) n = n.min(col.min);
      if (col.max !== undefined) n = n.max(col.max);
      base = n;
      break;
    }
  }
  return col.required ? base : base.nullable().optional();
}

function rowSchema(columns: Column[]) {
  const shape: Record<string, ZodTypeAny> = {
    id: z.string().uuid(),
    updated_at: isoTime,
    deleted_at: isoTime.nullable().optional(),
  };
  for (const col of columns) shape[col.name] = columnSchema(col);
  return z.object(shape).strip();
}

const pushShape: Record<string, ZodTypeAny> = {};
for (const table of syncTables) pushShape[table.name] = z.array(rowSchema(table.columns)).max(1000).optional();

export const syncSchema = z.object({
  since: z.number().int().min(0),
  push: z.object(pushShape).default({}),
});

export type SyncRow = Record<string, unknown> & { id: string; updated_at: string; deleted_at?: string | null };
export type SyncBody = { since: number; push: Partial<Record<SyncTableName, SyncRow[]>> };

export function zodHttpError(error: ZodError, body: unknown): HttpError {
  const issue = error.issues[0];
  const where = issue?.path.join('.') || 'body';
  let id: string | undefined;
  if (issue && issue.path.length >= 3 && body && typeof body === 'object') {
    const [, table, index] = issue.path;
    const rows = (body as { push?: Record<string, unknown[]> }).push?.[String(table)];
    const row = Array.isArray(rows) ? rows[Number(index)] : undefined;
    if (row && typeof row === 'object' && 'id' in row && typeof row.id === 'string') id = row.id;
  }
  return new HttpError(422, `${where}: ${issue?.message ?? 'invalid'}`, id);
}
