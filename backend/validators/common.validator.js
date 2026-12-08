import mongoose from 'mongoose';
import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export function isValidObjectId(value) {
  return (
    typeof value === 'string' &&
    OBJECT_ID_REGEX.test(value) &&
    mongoose.Types.ObjectId.isValid(value)
  );
}

export const objectIdSchema = z
  .string({ error: 'Identifier must be a string.' })
  .trim()
  .refine(isValidObjectId, 'Must be a valid 24-character MongoDB ObjectId.');

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export function buildBooleanQuerySchema() {
  return z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional();
}
