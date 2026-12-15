import { z } from 'zod';

const email = z.email().transform((e) => e.toLowerCase().trim());
const name = z.string().trim().min(1).max(120);

/**
 * Sign-up happens in Supabase Auth. Right after, the web app calls POST /onboarding with this to
 * create the profile row, the agency (user becomes OWNER) and a first sub-account.
 */
export const onboardingSchema = z.object({
  name,
  agencyName: name,
  /** Name of the first sub-account. Defaults to the agency name. */
  locationName: name.optional(),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const createLocationSchema = z.object({
  name,
  timezone: z.string().max(64).default('UTC'),
  phone: z.string().max(32).optional(),
  website: z.url().optional(),
});
export type CreateLocationInput = z.infer<typeof createLocationSchema>;

export const updateLocationSchema = createLocationSchema.partial();
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;

/** Invites by email through Supabase Auth; an existing user just gets the new roles. */
export const inviteUserSchema = z.object({
  email,
  name,
  agencyRole: z.enum(['ADMIN', 'USER']).optional(),
  locationRoles: z
    .array(z.object({ locationId: z.string().min(1), role: z.enum(['ADMIN', 'USER']) }))
    .default([]),
});
export type InviteUserInput = z.infer<typeof inviteUserSchema>;

export const mediaUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  contentType: z.string().max(120).optional(),
});
export type MediaUploadInput = z.infer<typeof mediaUploadSchema>;
