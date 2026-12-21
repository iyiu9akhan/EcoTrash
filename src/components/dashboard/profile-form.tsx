'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ImageUploadField, type UploadedImageValue } from './image-upload-field';
import { DashboardPageHeader } from './page-header';
import { DetailRow, Panel } from './panel';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
import {
  ApiError,
  updateProfile,
  type ApiUser,
  type UpdateProfileInput,
} from '@/lib/api-client';
import { authClient } from '@/lib/auth-client';
import { notifyCurrentUserUpdated, resolveAvatarUrl } from '@/lib/use-current-user';

const profileSchema = z.object({
  phone: z
    .string()
    .trim()
    .max(20, 'Keep the phone number under 20 characters.')
    .refine(
      (value) => value === '' || /^\+?[1-9]\d{1,14}$/.test(value),
      'Use a valid phone number, e.g. +8801700000000.',
    ),
});

type ProfileValues = z.infer<typeof profileSchema>;

type ImageState = UploadedImageValue | null | undefined;

function initials(name: string | undefined): string {
  if (!name) {
    return 'ET';
  }
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function ProfileForm({ user }: { user: ApiUser }) {
  const { data: session } = authClient.useSession();
  const [image, setImage] = useState<ImageState>(
    user.profileImage
      ? { publicId: user.profileImagePublicId ?? '', url: user.profileImage }
      : undefined,
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onTouched',
    defaultValues: { phone: user.phone ?? '' },
  });

  const uploadPurpose = useMemo(
    () => (user.role === 'CUSTOMER' ? 'CUSTOMER_PROFILE_IMAGE' : 'OPERATOR_PROFILE_IMAGE'),
    [user.role],
  );

  async function onSubmit(values: ProfileValues): Promise<void> {
    setSubmitError(null);
    const phone = values.phone.trim();

    const payload: UpdateProfileInput = { phone: phone ? phone : null };
    if (image === null) {
      payload.profileImage = null;
      payload.profileImagePublicId = null;
    } else if (image) {
      payload.profileImage = image.url;
      if (image.publicId) {
        payload.profileImagePublicId = image.publicId;
      }
    }

    try {
      const { user: updated } = await updateProfile(payload);
      form.reset({ phone: updated.phone ?? '' });
      setImage(
        updated.profileImage
          ? { publicId: updated.profileImagePublicId ?? '', url: updated.profileImage }
          : undefined,
      );
      notifyCurrentUserUpdated();
      toast.success('Profile updated');
    } catch (cause) {
      setSubmitError(
        cause instanceof ApiError ? cause.message : 'Your profile could not be updated.',
      );
    }
  }

  // Same precedence as the header/sidebar: saved custom image, then the
  // Google/OAuth picture. `image` is the local (possibly unsaved) copy.
  const avatarUrl = resolveAvatarUrl(image?.url, session?.user.image);

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Account"
        title="Profile"
        description="Your contact details and profile image. Role and account state stay server-managed."
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Panel
          title="Account identity"
          description="Name, email and role come from your sign-in account and EcoTrash profile."
        >
          <div className="flex items-center gap-4">
            <Avatar className="size-14 shrink-0 border border-border">
              {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
              <AvatarFallback>{initials(session?.user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">
                {session?.user.name ?? 'EcoTrash account'}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {session?.user.email ?? 'Signed in'}
              </p>
              <Badge variant="secondary" className="mt-1.5">
                {user.role}
              </Badge>
            </div>
          </div>

          <dl className="mt-5 grid gap-3 border-t border-border/70 pt-4">
            <DetailRow label="Account state">
              {user.isActive ? 'Active' : 'Disabled'}
            </DetailRow>
            <DetailRow label="Service area">
              {user.serviceAreaId ? 'Assigned by EcoTrash' : 'Not assigned'}
            </DetailRow>
          </dl>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Name and email are managed by your sign-in account. Role, assignments and account
            state can only be changed by an EcoTrash admin.
          </p>
        </Panel>

        <Panel
          title="Contact details"
          description="The collection team uses these details to reach you about a pickup."
        >
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-5">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone number</FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        autoComplete="tel"
                        placeholder="+8801700000000"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Include the country code. Leave empty to remove the saved number.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-2">
                <p className="text-sm font-semibold leading-none">Profile image</p>
                <ImageUploadField
                  id="profile-image"
                  purpose={uploadPurpose}
                  value={image ?? undefined}
                  onChange={setImage}
                  hint="JPEG, PNG or WebP up to 2 MB."
                />
              </div>

              {submitError ? (
                <p className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
                  {submitError}
                </p>
              ) : null}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? 'Saving…' : 'Save changes'}
                </Button>
              </div>
            </form>
          </Form>
        </Panel>
      </div>
    </div>
  );
}

