'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Plus, Send, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  DashboardEmpty,
  DashboardError,
  DashboardLoading,
} from '@/components/dashboard/feedback';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { ImageUploadField } from '@/components/dashboard/image-upload-field';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, type ApiUser } from '@/lib/api-client';
import { dhakaDateDaysFromNow, formatBdt, formatDhakaDate, todayInDhaka } from '@/lib/format';
import { isValidOptionalPhone, normalizeBangladeshPhone } from '@/lib/phone';
import {
  PICKUP_TIME_SLOTS,
  PICKUP_TIME_SLOT_LABELS,
  createCollectionRequest,
} from '@/lib/requests';
import { useActiveCategories, useActiveServiceAreas } from '@/lib/use-catalog';

const itemSchema = z.object({
  categoryId: z.string().min(1, 'Choose a waste category.'),
  estimatedWeightKg: z
    .string()
    .trim()
    .min(1, 'Enter the estimated weight.')
    .refine((value) => {
      const weight = Number(value);
      return Number.isFinite(weight) && weight > 0 && weight <= 100_000;
    }, 'Enter a weight greater than 0 and up to 100,000 kg.'),
  description: z.string().max(500, 'Keep the description under 500 characters.'),
  wasteImage: z.string(),
  wasteImagePublicId: z.string(),
});

const requestFormSchema = z
  .object({
    items: z
      .array(itemSchema)
      .min(1, 'Add at least one material.')
      .max(20, 'You can add up to 20 materials.'),
    serviceAreaId: z.string().min(1, 'Choose a service area.'),
    pickupAddress: z
      .string()
      .trim()
      .min(5, 'Enter the full pickup address.')
      .max(500, 'Keep the address under 500 characters.'),
    contactPhone: z
      .string()
      .trim()
      .max(20, 'Keep the phone number under 20 characters.')
      .refine(
        isValidOptionalPhone,
        'Enter a valid phone number in the 01XXXXXXXXX format.',
      ),
    preferredDate: z
      .string()
      .min(1, 'Choose a preferred date.')
      .refine(
        (value) => value >= todayInDhaka() && value <= dhakaDateDaysFromNow(90),
        'Choose a date between today and 90 days from now.',
      ),
    preferredTimeSlot: z.enum(PICKUP_TIME_SLOTS),
    instructions: z.string().max(1000, 'Keep instructions under 1,000 characters.'),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    value.items.forEach((item, index) => {
      if (!item.categoryId) {
        return;
      }
      if (seen.has(item.categoryId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['items', index, 'categoryId'],
          message: 'This category is already in the request.',
        });
      }
      seen.add(item.categoryId);
    });
  });

type RequestFormValues = z.infer<typeof requestFormSchema>;

const emptyItem: RequestFormValues['items'][number] = {
  categoryId: '',
  estimatedWeightKg: '',
  description: '',
  wasteImage: '',
  wasteImagePublicId: '',
};

export function RequestForm({ user }: { user: ApiUser }) {
  const router = useRouter();
  const categoriesResource = useActiveCategories();
  const areasResource = useActiveServiceAreas();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<RequestFormValues>({
    resolver: zodResolver(requestFormSchema),
    mode: 'onTouched',
    defaultValues: {
      items: [emptyItem],
      serviceAreaId: '',
      pickupAddress: '',
      contactPhone: user.phone ?? '',
      preferredDate: '',
      preferredTimeSlot: '09:00-12:00',
      instructions: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });
  const values = useWatch({ control: form.control });
  const categories = useMemo(
    () => categoriesResource.data ?? [],
    [categoriesResource.data],
  );
  const areas = useMemo(() => areasResource.data ?? [], [areasResource.data]);
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const watchedItems = values.items ?? [];
  const estimate = watchedItems.reduce((total, item) => {
    const category = item?.categoryId ? categoryById.get(item.categoryId) : undefined;
    const weight = Number(item?.estimatedWeightKg);
    return total + (category && Number.isFinite(weight) && weight > 0 ? category.pricePerKg * weight : 0);
  }, 0);
  const estimatedWeight = watchedItems.reduce((total, item) => {
    const weight = Number(item?.estimatedWeightKg);
    return total + (Number.isFinite(weight) && weight > 0 ? weight : 0);
  }, 0);
  const selectedArea = areas.find((area) => area.id === values.serviceAreaId);

  async function onSubmit(input: RequestFormValues): Promise<void> {
    setSubmitError(null);

    try {
      const { request } = await createCollectionRequest({
        items: input.items.map((item) => ({
          categoryId: item.categoryId,
          estimatedWeightKg: Number(item.estimatedWeightKg),
          ...(item.description.trim() ? { description: item.description.trim() } : {}),
          ...(item.wasteImage && item.wasteImagePublicId
            ? { wasteImage: item.wasteImage, wasteImagePublicId: item.wasteImagePublicId }
            : {}),
        })),
        serviceAreaId: input.serviceAreaId,
        pickupAddress: input.pickupAddress.trim(),
        ...(normalizeBangladeshPhone(input.contactPhone)
          ? { contactPhone: normalizeBangladeshPhone(input.contactPhone) }
          : {}),
        preferredDate: input.preferredDate,
        preferredTimeSlot: input.preferredTimeSlot,
        ...(input.instructions.trim() ? { instructions: input.instructions.trim() } : {}),
      });

      toast.success(
        request.requestNumber
          ? `Request ${request.requestNumber} submitted`
          : 'Pickup request submitted',
      );
      router.push(`/dashboard/requests/${request.id}`);
    } catch (cause) {
      setSubmitError(
        cause instanceof ApiError ? cause.message : 'The request could not be submitted.',
      );
    }
  }

  if (categoriesResource.isLoading || areasResource.isLoading) {
    return <DashboardLoading label="Loading the live catalogue…" rows={4} />;
  }

  if (categoriesResource.error) {
    return (
      <DashboardError message={categoriesResource.error} onRetry={categoriesResource.reload} />
    );
  }

  if (areasResource.error) {
    return <DashboardError message={areasResource.error} onRetry={areasResource.reload} />;
  }

  if (categories.length === 0 || areas.length === 0) {
    return (
      <DashboardEmpty
        title="Pickup requests are not open yet"
        description="EcoTrash needs at least one active waste category and one active service area before a request can be placed."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/waste-categories">Browse the catalogue</Link>
          </Button>
        }
      />
    );
  }

  return (
    <Form {...form}>
      <DashboardPageHeader
        eyebrow="Pickups"
        title="New pickup request"
        description="List your materials, choose a Dhaka service area and a preferred time. Payment is collected only after the collection is weighed."
      />
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <form
          id="pickup-request-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="grid min-w-0 gap-5"
        >
          <section
            aria-labelledby="request-materials-heading"
            className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6"
          >
            <SectionIntro
              step={1}
              id="request-materials-heading"
              title="Materials"
              description="Choose each waste category you want collected and estimate the weight."
            />

            <div className="mt-5 grid gap-5">
              {fields.map((field, index) => {
                const itemValue = watchedItems[index];
                const imageValue =
                  itemValue?.wasteImage && itemValue.wasteImagePublicId
                    ? { publicId: itemValue.wasteImagePublicId, url: itemValue.wasteImage }
                    : undefined;

                return (
                  <div
                    key={field.id}
                    className="border-t border-border/70 pt-5 first:border-t-0 first:pt-0"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p className="text-eyebrow font-semibold uppercase text-muted-foreground">
                        Material {index + 1}
                      </p>
                      {fields.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => remove(index)}
                        >
                          <Trash2 aria-hidden="true" />
                          Remove
                        </Button>
                      ) : null}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name={`items.${index}.categoryId`}
                        render={({ field: categoryField }) => (
                          <FormItem>
                            <FormLabel>Waste category</FormLabel>
                            <FormControl>
                              <Select {...categoryField}>
                                <option value="">Select a category</option>
                                {categories.map((category) => (
                                  <option key={category.id} value={category.id}>
                                    {category.name} · {formatBdt(category.pricePerKg)}/kg
                                  </option>
                                ))}
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`items.${index}.estimatedWeightKg`}
                        render={({ field: weightField }) => (
                          <FormItem>
                            <FormLabel>Estimated weight (kg)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                inputMode="decimal"
                                min="0.1"
                                max="100000"
                                step="0.1"
                                placeholder="e.g. 4.5"
                                {...weightField}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name={`items.${index}.description`}
                        render={({ field: descriptionField }) => (
                          <FormItem>
                            <FormLabel>Description (optional)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g. Rinsed bottles and containers"
                                {...descriptionField}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`items.${index}.wasteImagePublicId`}
                        render={() => (
                          <FormItem>
                            <FormLabel htmlFor={`waste-image-${index}`}>
                              Waste photo (optional)
                            </FormLabel>
                            <ImageUploadField
                              id={`waste-image-${index}`}
                              purpose="WASTE_ITEM_IMAGE"
                              value={imageValue}
                              onChange={(value) => {
                                form.setValue(`items.${index}.wasteImage`, value?.url ?? '', {
                                  shouldDirty: true,
                                });
                                form.setValue(
                                  `items.${index}.wasteImagePublicId`,
                                  value?.publicId ?? '',
                                  { shouldDirty: true },
                                );
                              }}
                              hint="JPEG, PNG or WebP up to 5 MB."
                            />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-5"
              onClick={() => append({ ...emptyItem })}
              disabled={fields.length >= 20}
            >
              <Plus aria-hidden="true" />
              Add another material
            </Button>
          </section>

          <section
            aria-labelledby="request-pickup-heading"
            className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6"
          >
            <SectionIntro
              step={2}
              id="request-pickup-heading"
              title="Pickup details"
              description="Where and when should the collection team arrive?"
            />

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="serviceAreaId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Service area</FormLabel>
                    <FormControl>
                      <Select {...field}>
                        <option value="">Select a service area</option>
                        {areas.map((area) => (
                          <option key={area.id} value={area.id}>
                            {area.name}
                            {area.code ? ` (${area.code})` : ''}
                          </option>
                        ))}
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="contactPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact phone (optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        autoComplete="tel"
                        placeholder="01700000000"
                        {...field}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="preferredDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        min={todayInDhaka()}
                        max={dhakaDateDaysFromNow(90)}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="preferredTimeSlot"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred time</FormLabel>
                    <FormControl>
                      <Select {...field}>
                        {PICKUP_TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {PICKUP_TIME_SLOT_LABELS[slot]}
                          </option>
                        ))}
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="pickupAddress"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Pickup address</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="House 12, Road 5, Dhanmondi, Dhaka 1205"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="instructions"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Instructions (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={2}
                        placeholder="Gate code, landmarks or anything the team should know."
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Visible only to the collection team handling your pickup.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </section>
        </form>

        <aside className="min-w-0 xl:sticky xl:top-20">
          <div className="min-w-0 rounded-2xl border border-border/70 bg-card p-5">
            <p className="text-eyebrow font-semibold uppercase text-muted-foreground">
              Saved-price estimate
            </p>
            <p className="mt-2 text-3xl font-semibold break-words tabular-nums text-primary">
              {formatBdt(estimate)}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Based on today&apos;s Admin rates. The final price is confirmed after the team
              weighs your materials.
            </p>

            <dl className="mt-5 grid gap-2.5 border-t border-border/70 pt-4 text-sm">
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-x-3">
                <dt className="min-w-0 text-muted-foreground">Materials</dt>
                <dd className="min-w-0 text-right font-medium tabular-nums">
                  {watchedItems.length}
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-x-3">
                <dt className="min-w-0 text-muted-foreground">Estimated weight</dt>
                <dd className="min-w-0 text-right font-medium tabular-nums">
                  {estimatedWeight.toFixed(1)} kg
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-x-3">
                <dt className="min-w-0 text-muted-foreground">Service area</dt>
                <dd className="min-w-0 text-right font-medium break-words [overflow-wrap:anywhere]">
                  {selectedArea?.name ?? 'Not selected'}
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-x-3">
                <dt className="min-w-0 text-muted-foreground">Preferred pickup</dt>
                <dd className="min-w-0 text-right font-medium break-words [overflow-wrap:anywhere]">
                  {values.preferredDate ? formatDhakaDate(values.preferredDate) : 'Not selected'}
                </dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-border/70 pt-4">
              <p className="text-sm font-semibold">Review</p>
              {watchedItems.length > 0 ? (
                <ul className="mt-2 grid gap-1.5 text-sm">
                  {watchedItems.map((item, index) => {
                    const category = item?.categoryId
                      ? categoryById.get(item.categoryId)
                      : undefined;
                    const weight = Number(item?.estimatedWeightKg);
                    const hasWeight = Number.isFinite(weight) && weight > 0;
                    return (
                      <li
                        key={index}
                        className="flex items-start justify-between gap-3"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">
                            {category?.name ?? 'Select a category'}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {hasWeight && category
                              ? `${weight} kg × ${formatBdt(category.pricePerKg)}/kg`
                              : 'Enter a weight to price this item'}
                          </span>
                        </span>
                        <span className="shrink-0 font-medium tabular-nums">
                          {hasWeight && category
                            ? formatBdt(category.pricePerKg * weight)
                            : '—'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              <dl className="mt-3 grid gap-2.5 text-sm">
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-x-3">
                  <dt className="min-w-0 text-muted-foreground">Pickup address</dt>
                  <dd className="min-w-0 text-right font-medium break-words [overflow-wrap:anywhere]">
                    {values.pickupAddress?.trim() ? values.pickupAddress : 'Not entered yet'}
                  </dd>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-x-3">
                  <dt className="min-w-0 text-muted-foreground">Preferred time</dt>
                  <dd className="min-w-0 text-right font-medium">
                    {values.preferredTimeSlot
                      ? PICKUP_TIME_SLOT_LABELS[values.preferredTimeSlot]
                      : 'Not selected'}
                  </dd>
                </div>
              </dl>
            </div>

            {submitError ? (
              <p className="mt-4 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
                {submitError}
              </p>
            ) : null}

            <Button
              type="submit"
              form="pickup-request-form"
              className="mt-5 w-full"
              disabled={form.formState.isSubmitting}
              aria-busy={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Send aria-hidden="true" />
              )}
              {form.formState.isSubmitting ? 'Submitting…' : 'Submit request'}
            </Button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Payment is collected after your materials are weighed.
            </p>
          </div>
        </aside>
      </div>
    </Form>
  );
}

function SectionIntro({
  step,
  id,
  title,
  description,
}: {
  step: number;
  id: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center rounded-full border border-border text-xs font-semibold tabular-nums text-muted-foreground"
      >
        {step}
      </span>
      <div>
        <h3 id={id} className="text-base font-semibold">
          {title}
        </h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

