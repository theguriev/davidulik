import { getRouterParam, readBody, type H3Event } from 'h3'
import { z } from 'zod'
import { fail } from './errors'

export const loginSchema = z.object({
  login: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(256),
})

export const scanSchema = z.object({
  barcode: z.string().trim().min(1).max(128),
})

/// ~1.5 MB of JPEG once base64 is undone; the app downsizes before sending.
const MAX_PHOTO_CHARS = 2_000_000

export const photoSchema = z.object({
  /// What the worker typed: the pack's number on the position (1…N) or its
  /// whole barcode.
  packNumber: z.string().trim().min(1).max(128),
  photo: z
    .string()
    .max(MAX_PHOTO_CHARS)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
})

export const stateSchema = z.enum(['waiting', 'active', 'done'])

export const parseBody = async <T extends z.ZodTypeAny>(
  event: H3Event,
  schema: T,
): Promise<z.infer<T>> => {
  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw fail(400, 'validation', 'Validation error', {
      fields: parsed.error.flatten().fieldErrors,
    })
  }
  return parsed.data
}

const uuid = z.string().uuid()

/// A malformed id is «no such thing», not a 500 from Postgres.
export const idParam = (event: H3Event, name = 'id'): string => {
  const parsed = uuid.safeParse(getRouterParam(event, name))
  if (!parsed.success) throw fail(404, 'not_found', 'Not found')
  return parsed.data
}
