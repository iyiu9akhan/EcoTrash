'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, MoreHorizontal, Pencil, Plus, RefreshCw, Tags, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { CategoryImage } from '@/components/catalog/category-image';
import { toast } from 'sonner';
import { DashboardEmpty, DashboardError, DashboardLoading } from '@/components/dashboard/feedback';
import { ListFilters, ListSearchForm, ListToolbar } from '@/components/dashboard/list-toolbar';
import { MobileRecordCard, MobileRecordField, MobileRecordList } from '@/components/dashboard/mobile-record-card';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { ImageUploadField, type UploadedImageValue } from '@/components/dashboard/image-upload-field';
import { ActiveBadge, ConfirmDialog, DetailField, PaginationBar } from './admin-shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '@/lib/admin';
import { ApiError } from '@/lib/api-client';
import type { ApiWasteCategory } from '@/lib/catalog';
import { buildCategoryUpdateInput } from '@/lib/category-edit';
import { formatBdt, formatDhakaDateTime } from '@/lib/format';
import { categoryFormSchema, type CategoryFormValues } from '@/lib/form-schemas';
import { useApiResource } from '@/lib/use-api-resource';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const PAGE_SIZE = 10;

const ACTIVE_FILTER_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
] as const;

type DialogMode = 'create' | 'edit' | 'view' | null;

const EMPTY_FORM: CategoryFormValues = {
  name: '',
  description: '',
  acceptedExamples: '',
  pricePerKg: '',
  isActive: true,
};

export function AdminCategories() {
  const [draftQuery, setDraftQuery] = useState('');
  const query = useDebouncedValue(draftQuery);
  const [activeFilter, setActiveFilter] = useState('');
  const [sort, setSort] = useState('name');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const [mode, setMode] = useState<DialogMode>(null);
  const [selected, setSelected] = useState<ApiWasteCategory | null>(null);
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    mode: 'onTouched',
    defaultValues: EMPTY_FORM,
  });
  const formErrors = form.formState.errors;
  // Controlled so an image upload re-render can never reset the loaded state.
  const isActiveValue = useWatch({ control: form.control, name: 'isActive' });
  const [image, setImage] = useState<UploadedImageValue | null | undefined>(undefined);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiWasteCategory | null>(null);

  const resource = useApiResource(
    (signal) =>
      listCategories(
        {
          page,
          limit: PAGE_SIZE,
          ...(query ? { q: query } : {}),
          ...(activeFilter ? { isActive: activeFilter === 'active' } : {}),
          sort,
          order,
        },
        signal,
      ),
    `admin-categories:${query}:${activeFilter}:${sort}:${order}:${page}`,
  );

  const categories = resource.data?.categories ?? [];

  function openCreate(): void {
    setSelected(null);
    form.reset(EMPTY_FORM);
    setImage(undefined);
    setMode('create');
  }

  function openView(category: ApiWasteCategory): void {
    setSelected(category);
    setMode('view');
  }

  function openEdit(category: ApiWasteCategory): void {
    setSelected(category);
    form.reset({
      name: category.name,
      description: category.description ?? '',
      acceptedExamples: category.acceptedExamples ?? '',
      pricePerKg: String(category.pricePerKg),
      isActive: category.isActive,
    });
    setImage(
      category.image
        ? { publicId: category.imagePublicId ?? '', url: category.image }
        : undefined,
    );
    setMode('edit');
  }

  async function save(values: CategoryFormValues): Promise<void> {
    const name = values.name.trim();
    const price = Number(values.pricePerKg);

    try {
      if (mode === 'create') {
        if (!image) {
          toast.error('Upload a category image first.');
          return;
        }
        await createCategory({
          name,
          pricePerKg: price,
          isActive: values.isActive,
          ...(values.description.trim() ? { description: values.description.trim() } : {}),
          ...(values.acceptedExamples.trim()
            ? { acceptedExamples: values.acceptedExamples.trim() }
            : {}),
          image: image.url,
          imagePublicId: image.publicId,
        });
        toast.success('Category created');
      } else if (mode === 'edit' && selected) {
        // isActive is sent only when explicitly toggled; an image replacement
        // or any other edit preserves the stored state.
        await updateCategory(
          selected.id,
          buildCategoryUpdateInput(values, selected, image),
        );
        toast.success('Category updated');
      }
      setMode(null);
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The category could not be saved.');
    }
  }

  async function toggleActive(category: ApiWasteCategory): Promise<void> {
    setPendingId(category.id);
    try {
      await updateCategory(category.id, { isActive: !category.isActive });
      toast.success(category.isActive ? 'Category deactivated' : 'Category activated');
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The category could not be updated.');
    } finally {
      setPendingId(null);
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleteTarget) {
      return;
    }
    setPendingId(deleteTarget.id);
    try {
      await deleteCategory(deleteTarget.id);
      toast.success('Category deleted');
      setDeleteTarget(null);
      resource.reload();
    } catch (cause) {
      toast.error(
        cause instanceof ApiError
          ? cause.message
          : 'The category could not be deleted. Deactivate it instead.',
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Admin"
        title="Waste categories"
        description="Manage the catalogue customers pick from. Category edits and deactivation never rewrite the name or price snapshots stored on existing requests."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resource.reload}
              disabled={resource.isLoading}
            >
              <RefreshCw
                aria-hidden="true"
                className={resource.isLoading ? 'animate-spin motion-reduce:animate-none' : undefined}
              />
              Refresh
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus aria-hidden="true" />
              New category
            </Button>
          </>
        }
      />

      <ListToolbar>
        <ListSearchForm
          value={draftQuery}
          onChange={(value) => {
            setDraftQuery(value);
            setPage(1);
          }}
          placeholder="Search categories by name"
          ariaLabel="Search categories"
        />
        <ListFilters>
          <div
            role="tablist"
            aria-label="Filter categories by state"
            className="inline-flex w-full rounded-lg border border-border/70 bg-muted/40 p-1 sm:w-auto"
          >
            {ACTIVE_FILTER_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={activeFilter === option.value}
                variant={activeFilter === option.value ? 'secondary' : 'ghost'}
                size="sm"
                className="flex-1 sm:flex-none"
                onClick={() => {
                  setActiveFilter(option.value);
                  setPage(1);
                }}
              >
                {option.label}
              </Button>
            ))}
          </div>
          <Select
            aria-label="Sort categories"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-44"
          >
            <option value="name">Sort: Name</option>
            <option value="pricePerKg">Sort: Price per kg</option>
            <option value="createdAt">Sort: Created</option>
            <option value="updatedAt">Sort: Updated</option>
            <option value="isActive">Sort: Active state</option>
          </Select>
          <Select
            aria-label="Sort direction"
            value={order}
            onChange={(event) => {
              setOrder(event.target.value as 'asc' | 'desc');
              setPage(1);
            }}
            className="w-full sm:w-32"
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </Select>
        </ListFilters>
      </ListToolbar>

      {resource.isLoading ? (
        <DashboardLoading label="Loading waste categories…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : categories.length === 0 ? (
        <DashboardEmpty
          icon={Tags}
          title="No categories match"
          description="Create a category or clear the search and filters."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table aria-label="Waste categories" className="min-w-[38rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Price / kg</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <CategoryImage
                          src={category.image}
                          className="size-9 rounded-lg"
                          sizes="36px"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{category.name}</p>
                          {category.description ? (
                            <p className="max-w-72 truncate text-xs text-muted-foreground">
                              {category.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                      {formatBdt(category.pricePerKg)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <ActiveBadge isActive={category.isActive} />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void toggleActive(category)}
                          disabled={pendingId === category.id}
                          aria-label={
                            category.isActive
                              ? `Deactivate ${category.name}`
                              : `Reactivate ${category.name}`
                          }
                        >
                          {category.isActive ? 'Deactivate' : 'Reactivate'}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {category.updatedAt ? formatDhakaDateTime(category.updatedAt) : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${category.name}`}>
                            <MoreHorizontal aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openView(category)}>
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => openEdit(category)}>
                            <Pencil aria-hidden="true" />
                            Edit category
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => void toggleActive(category)}
                            disabled={pendingId === category.id}
                          >
                            {category.isActive ? 'Deactivate' : 'Reactivate'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setDeleteTarget(category)}
                          >
                            <Trash2 aria-hidden="true" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <MobileRecordList>
            {categories.map((category) => (
              <MobileRecordCard
                key={category.id}
                title={
                  <span className="flex min-w-0 items-center gap-3">
                    <CategoryImage
                      src={category.image}
                      className="size-10 rounded-lg"
                      sizes="40px"
                    />
                    <span className="min-w-0 truncate">{category.name}</span>
                  </span>
                }
                subtitle={
                  category.description ? (
                    <span className="line-clamp-2">{category.description}</span>
                  ) : undefined
                }
                badge={<ActiveBadge isActive={category.isActive} />}
                meta={
                  <>
                    <MobileRecordField label="Price / kg">
                      {formatBdt(category.pricePerKg)}
                    </MobileRecordField>
                    <MobileRecordField label="Updated" className="col-span-2">
                      {category.updatedAt ? formatDhakaDateTime(category.updatedAt) : '—'}
                    </MobileRecordField>
                  </>
                }
                actions={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openView(category)}
                    >
                      View
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(category)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void toggleActive(category)}
                      disabled={pendingId === category.id}
                    >
                      {category.isActive ? 'Deactivate' : 'Reactivate'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteTarget(category)}
                    >
                      <Trash2 aria-hidden="true" />
                      Delete
                    </Button>
                  </>
                }
              />
            ))}
          </MobileRecordList>
        </>
      )}

      <PaginationBar
        pagination={resource.data?.pagination}
        onPageChange={setPage}
        label="category"
      />

      <Dialog
        open={mode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setMode(null);
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {mode === 'create'
                ? 'New waste category'
                : mode === 'edit'
                  ? 'Edit category'
                  : (selected?.name ?? 'Category details')}
            </DialogTitle>
            <DialogDescription>
              {mode === 'view'
                ? 'Read-only details. Existing request snapshots are never affected by later edits.'
                : 'English copy, BDT pricing. The image is required and uploads through the signed Cloudinary flow.'}
            </DialogDescription>
          </DialogHeader>

          {mode === 'view' && selected ? (
            <div className="grid gap-4">
              <CategoryImage
                src={selected.image}
                alt={`${selected.name} category`}
                className="h-36 w-full rounded-xl"
                sizes="(min-width: 640px) 320px, 100vw"
              />
              <dl className="grid gap-3 sm:grid-cols-2">
                <DetailField label="Name">{selected.name}</DetailField>
                <DetailField label="Price per kg">{formatBdt(selected.pricePerKg)}</DetailField>
                <DetailField label="State">
                  <ActiveBadge isActive={selected.isActive} />
                </DetailField>
                <DetailField label="Updated">
                  {selected.updatedAt ? formatDhakaDateTime(selected.updatedAt) : '—'}
                </DetailField>
                <DetailField label="Description">
                  {selected.description || 'No description'}
                </DetailField>
                <DetailField label="Accepted examples">
                  {selected.acceptedExamples || 'Not set'}
                </DetailField>
              </dl>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMode(null)}>
                  Close
                </Button>
                <Button type="button" onClick={() => openEdit(selected)}>
                  <Pencil aria-hidden="true" />
                  Edit category
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <label htmlFor="category-name" className="text-sm font-medium">
                    Name
                  </label>
                  <Input
                    id="category-name"
                    maxLength={120}
                    aria-invalid={formErrors.name ? true : undefined}
                    {...form.register('name')}
                  />
                  {formErrors.name ? (
                    <p className="text-xs text-destructive">{formErrors.name.message}</p>
                  ) : null}
                </div>
                <div className="grid gap-2">
                  <label htmlFor="category-price" className="text-sm font-medium">
                    Price per kg (BDT)
                  </label>
                  <Input
                    id="category-price"
                    type="number"
                    min={0}
                    max={1_000_000}
                    step="0.01"
                    aria-invalid={formErrors.pricePerKg ? true : undefined}
                    {...form.register('pricePerKg')}
                  />
                  {formErrors.pricePerKg ? (
                    <p className="text-xs text-destructive">{formErrors.pricePerKg.message}</p>
                  ) : null}
                </div>
                <div className="grid gap-2">
                  <label htmlFor="category-description" className="text-sm font-medium">
                    Description
                  </label>
                  <Textarea
                    id="category-description"
                    rows={3}
                    maxLength={2000}
                    aria-invalid={formErrors.description ? true : undefined}
                    {...form.register('description')}
                  />
                  {formErrors.description ? (
                    <p className="text-xs text-destructive">{formErrors.description.message}</p>
                  ) : null}
                </div>
                <div className="grid gap-2">
                  <label htmlFor="category-accepted-examples" className="text-sm font-medium">
                    Accepted waste examples
                  </label>
                  <Textarea
                    id="category-accepted-examples"
                    rows={2}
                    maxLength={2000}
                    placeholder="e.g. PET bottles, food containers, buckets"
                    aria-invalid={formErrors.acceptedExamples ? true : undefined}
                    {...form.register('acceptedExamples')}
                  />
                  {formErrors.acceptedExamples ? (
                    <p className="text-xs text-destructive">{formErrors.acceptedExamples.message}</p>
                  ) : null}
                </div>
                <div className="grid gap-2">
                  <span className="text-sm font-medium">Image</span>
                  <ImageUploadField
                    id="category-image"
                    purpose="WASTE_CATEGORY_IMAGE"
                    value={image}
                    onChange={setImage}
                    hint={
                      mode === 'create'
                        ? 'JPEG, PNG or WebP up to 5 MB. Required.'
                        : 'Upload a replacement to change the current image. JPEG, PNG or WebP up to 5 MB.'
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <label htmlFor="category-active" className="text-sm font-medium">
                    State
                  </label>
                  <Select
                    id="category-active"
                    value={isActiveValue ? 'true' : 'false'}
                    onChange={(event) =>
                      form.setValue('isActive', event.target.value === 'true', {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </Select>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMode(null)}
                  disabled={form.formState.isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => void form.handleSubmit(save)()}
                  disabled={form.formState.isSubmitting}
                  aria-busy={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? (
                    <Loader2
                      className="animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : null}
                  {form.formState.isSubmitting
                    ? 'Saving…'
                    : mode === 'create'
                      ? 'Create category'
                      : 'Save changes'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
        title="Delete this category?"
        description="Deletion is only allowed when no request or recycling center references the category. Otherwise deactivate it to keep history intact."
        confirmLabel="Delete category"
        onConfirm={() => void confirmDelete()}
        isPending={pendingId === deleteTarget?.id}
      />
    </div>
  );
}



