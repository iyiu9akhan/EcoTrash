/**
 * Pure helpers for the admin category edit dialog. No React or env imports so
 * the same rules run in the component and under the node test runner.
 */

export interface CategoryEditSource {
  id: string;
  isActive: boolean;
  imagePublicId?: string | null;
}

export interface CategoryEditValues {
  name: string;
  pricePerKg: string;
  description: string;
  acceptedExamples: string;
  isActive: boolean;
}

export interface CategoryImageDraft {
  publicId: string;
  url: string;
}

export interface CategoryUpdateInput {
  name: string;
  pricePerKg: number;
  description: string;
  acceptedExamples?: string;
  isActive?: boolean;
  image?: string;
  imagePublicId?: string;
}

/**
 * Builds the PATCH body for an edited category.
 *
 * `isActive` is included only when the admin explicitly changed it from the
 * value loaded with the record. An omitted field can never flip the stored
 * state, and an image upload/replacement never touches it.
 */
export function buildCategoryUpdateInput(
  values: CategoryEditValues,
  source: CategoryEditSource,
  image: CategoryImageDraft | null | undefined,
): CategoryUpdateInput {
  const imageChanged =
    image !== null &&
    image !== undefined &&
    image.publicId !== '' &&
    image.publicId !== (source.imagePublicId ?? '');

  return {
    name: values.name.trim(),
    pricePerKg: Number(values.pricePerKg),
    description: values.description.trim(),
    acceptedExamples: values.acceptedExamples?.trim() ?? '',
    ...(values.isActive !== source.isActive ? { isActive: values.isActive } : {}),
    ...(imageChanged ? { image: image.url, imagePublicId: image.publicId } : {}),
  };
}
