import { z } from 'zod';

/**
 * Shared client-side schemas. Limits mirror the EcoTrash-Server route schemas
 * so a field that is required or optional in one place never drifts from the
 * other. These validate before a request is sent; the API still re-validates.
 */

export const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

/**
 * Mirrors normalizeBangladeshPhone/isValidOptionalPhone from ./phone.
 * Kept local so this module has no runtime relative imports: the node test
 * runner loads it through type stripping, which does not resolve extensionless
 * specifiers. tests/form-schemas.test.mjs asserts both copies agree.
 */
export function normalizePhoneInput(raw: string): string {
  const stripped = raw.trim().replace(/[\s\-()]/g, '');
  if (!stripped) {
    return '';
  }
  if (/^01\d{9}$/.test(stripped)) {
    return `+880${stripped.slice(1)}`;
  }
  if (/^8801\d{9}$/.test(stripped)) {
    return `+${stripped}`;
  }
  return stripped;
}

export function isValidOptionalPhoneInput(raw: string): boolean {
  const normalized = normalizePhoneInput(raw);
  if (normalized === '') {
    return true;
  }
  return /^\+?[1-9]\d{1,14}$/.test(normalized);
}

/** Required-phone variant: empty input is invalid, format rules are the same. */
export function isValidRequiredPhoneInput(raw: string): boolean {
  if (!raw.trim()) {
    return false;
  }
  return isValidOptionalPhoneInput(raw);
}

export const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_PATTERN, 'Expected a 24-character id.');

/** Same shape the server accepts for auth emails (254 chars, one @, a dot). */
export const authEmailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .max(254, 'Keep the email under 254 characters.')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.');

export const signInSchema = z.object({
  email: authEmailSchema,
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(128, 'Keep the password under 128 characters.'),
});
export type SignInValues = z.infer<typeof signInSchema>;

/** Better Auth enforces an 8-character minimum on registration. */
export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(120, 'Keep the name under 120 characters.'),
  email: authEmailSchema,
  phone: z
    .string()
    .trim()
    .min(1, 'Enter your phone number.')
    .max(20, 'Keep the phone number under 20 characters.')
    .refine(
      isValidRequiredPhoneInput,
      'Enter a valid phone number in the 01XXXXXXXXX format.',
    ),
  password: z
    .string()
    .min(8, 'Use at least 8 characters.')
    .max(128, 'Keep the password under 128 characters.'),
});
export type SignUpValues = z.infer<typeof signUpSchema>;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a category name.')
    .max(120, 'Keep the name under 120 characters.'),
  pricePerKg: z
    .string()
    .trim()
    .min(1, 'Enter a price per kg.')
    .refine((value) => {
      const price = Number(value);
      return Number.isFinite(price) && price >= 0 && price <= 1_000_000;
    }, 'Enter a price between 0 and 1,000,000 BDT.'),
  description: z.string().max(2000, 'Keep the description under 2,000 characters.'),
  acceptedExamples: z.string().max(2000, 'Keep the accepted examples under 2,000 characters.'),
  isActive: z.boolean(),
});
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export type OperatorFormMode = 'create' | 'edit';

/**
 * One dialog serves create and edit. Identity fields (name/email/password)
 * only exist while creating; phone and assignments are shared. The server
 * normalizes 01XXXXXXXXX to E.164, so the client validates the same input.
 */
export function createOperatorFormSchema(mode: OperatorFormMode) {
  return z
    .object({
      name: z.string().max(120, 'Keep the name under 120 characters.'),
      email: z.string().max(254),
      password: z.string().max(128),
      phone: z
        .string()
        .max(20, 'Keep the phone number under 20 characters.')
        .refine(
          isValidOptionalPhoneInput,
          'Enter a valid phone number in the 01XXXXXXXXX format.',
        ),
      serviceAreaId: z.string(),
      recyclingCenterId: z.string(),
      isActive: z.boolean(),
    })
    .superRefine((value, ctx) => {
      if (mode !== 'create') {
        return;
      }
      if (!value.name.trim()) {
        ctx.addIssue({ code: 'custom', path: ['name'], message: 'Enter the operator name.' });
      }
      const email = authEmailSchema.safeParse(value.email);
      if (!email.success) {
        ctx.addIssue({
          code: 'custom',
          path: ['email'],
          message: email.error.issues[0]?.message ?? 'Enter a valid email address.',
        });
      }
      if (value.password.length < 8) {
        ctx.addIssue({
          code: 'custom',
          path: ['password'],
          message: 'Use at least 8 characters.',
        });
      }
      if (!isValidRequiredPhoneInput(value.phone)) {
        ctx.addIssue({
          code: 'custom',
          path: ['phone'],
          message: 'Enter the operator phone number in the 01XXXXXXXXX format.',
        });
      }
    });
}
export type OperatorFormValues = z.infer<ReturnType<typeof createOperatorFormSchema>>;

export interface RecyclingFormItem {
  categoryId: string;
  categoryName: string;
}

const WEIGHT_EPSILON = 0.001;

function optionalWeightText(min: number) {
  return z.string().refine((value) => {
    const weight = Number(value);
    return value.trim() !== '' && Number.isFinite(weight) && weight >= min;
  }, min > 0 ? 'Enter a weight greater than 0.' : 'Enter a weight of 0 or more.');
}

/**
 * Mirrors PATCH /api/operator/collection-requests/:id/recycling: every row is
 * for a material on the request, recyclable + non-recyclable must equal the
 * actual collected weight, and nothing may be negative.
 */
export function createRecyclingFormSchema(items: readonly RecyclingFormItem[]) {
  const categoryIds = items.map((item) => item.categoryId);

  return z
    .object({
      recyclingCenterId: z.string(),
      items: z
        .array(
          z.object({
            categoryId: z.string(),
            actualWeightKg: optionalWeightText(0.001),
            recyclableWeightKg: optionalWeightText(0),
            nonRecyclableWeightKg: optionalWeightText(0),
            recyclingCenterId: z.string(),
            processingNotes: z
              .string()
              .max(1000, 'Keep processing notes under 1,000 characters.'),
            processingStatus: z.enum(['PENDING', 'PROCESSED']),
          }),
        )
        .superRefine((rows, ctx) => {
          if (rows.length !== categoryIds.length) {
            ctx.addIssue({
              code: 'custom',
              message: 'Every material on the request must be included.',
            });
            return;
          }

          rows.forEach((row, index) => {
            const item = items[index];
            if (!item || row.categoryId !== item.categoryId) {
              ctx.addIssue({
                code: 'custom',
                path: [index, 'categoryId'],
                message: 'This material does not match the request.',
              });
              return;
            }

            const actual = Number(row.actualWeightKg);
            const recyclable = Number(row.recyclableWeightKg);
            const nonRecyclable = Number(row.nonRecyclableWeightKg);
            if (
              !Number.isFinite(actual) ||
              !Number.isFinite(recyclable) ||
              !Number.isFinite(nonRecyclable)
            ) {
              return;
            }

            if (Math.abs(recyclable + nonRecyclable - actual) > WEIGHT_EPSILON) {
              ctx.addIssue({
                code: 'custom',
                path: [index, 'nonRecyclableWeightKg'],
                message: `Recyclable + non-recyclable must equal the actual weight for ${item.categoryName}.`,
              });
            }
          });
        }),
    });
}
export type RecyclingFormValues = z.infer<ReturnType<typeof createRecyclingFormSchema>>;

const optionalObjectIdParam = z
  .string()
  .regex(OBJECT_ID_PATTERN)
  .optional()
  .catch(undefined);

/**
 * Query parameters of /dashboard/payments/return. Every value is untrusted
 * URL input: malformed ids are dropped (never used to build an API path) and
 * long gateway text is bounded before it is rendered.
 */
export const paymentReturnParamsSchema = z.object({
  outcome: z
    .enum(['success', 'failed', 'cancelled', 'error', 'unknown'])
    .catch('unknown'),
  paymentId: optionalObjectIdParam,
  requestId: optionalObjectIdParam,
  tranId: z.string().max(64).optional().catch(undefined),
  reason: z.string().max(300).optional().catch(undefined),
});
export type PaymentReturnParams = z.infer<typeof paymentReturnParamsSchema>;

/** Normalizes free-form return-view input into the schema's shape. */
export function parsePaymentReturnParams(
  read: (key: string) => string | null,
): PaymentReturnParams {
  return paymentReturnParamsSchema.parse({
    outcome: read('outcome') ?? undefined,
    paymentId: read('paymentId') ?? undefined,
    requestId: read('requestId') ?? undefined,
    tranId: read('tranId') ?? undefined,
    reason: read('reason') ?? undefined,
  });
}
