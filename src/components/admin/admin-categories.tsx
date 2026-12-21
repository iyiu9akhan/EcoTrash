'use client';

import { MoreHorizontal, Pencil, Plus, RefreshCw, Tags, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useState, type FormEvent } from 'react';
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
import { formatBdt, formatDhakaDateTime } from '@/lib/format';
import { useApiResource } from '@/lib/use-api-resource';

const PAGE_SIZE = 10;

type DialogMode = 'create' | 'edit' | 'view' | null;

interface CategoryFormState {
  name: string;
  description: string;
  pricePerKg: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  name: '',
  description: '',
  pricePerKg: '',
  isActive: true,
};

export function AdminCategories() {
  const [draftQuery, setDraftQuery] = useState('');
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [sort, setSort] = useState('name');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const [mode, setMode] = useState<DialogMode>(null);
  const [selected, setSelected] = useState<ApiWasteCategory | null>(null);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [image, setImage] = useState<UploadedImageValue | null | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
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
    setForm(EMPTY_FORM);
    setImage(undefined);
    setMode('create');
  }

  function openView(category: ApiWasteCategory): void {
    setSelected(category);
    setMode('view');
  }

  function openEdit(category: ApiWasteCategory): void {
    setSelected(category);
    setForm({
      name: category.name,
      description: category.description ?? '',
      pricePerKg: String(category.pricePerKg),
      isActive: category.isActive,
    });
    setImage(
      category.imagePublicId
        ? { publicId: category.imagePublicId, url: category.image }
        : undefined,
    );
    setMode('edit');
  }

  function applySearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setQuery(draftQuery.trim());
    setPage(1);
  }

  async function save(): Promise<void> {
    const name = form.name.trim();
    const price = Number(form.pricePerKg);

    if (!name) {
      toast.error('Enter a category name.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      toast.error('Enter a valid price per kg.');
      return;
    }

    setIsSaving(true);
    try {
      if (mode === 'create') {
        if (!image) {
          toast.error('Upload a category image first.');
          return;
        }
        await createCategory({
          name,
          pricePerKg: price,
          isActive: form.isActive,
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
          image: image.url,
          imagePublicId: image.publicId,
        });
        toast.success('Category created');
      } else if (mode === 'edit' && selected) {
        await updateCategory(selected.id, {
          name,
          pricePerKg: price,
          isActive: form.isActive,
          description: form.description.trim(),
          ...(image && image.publicId !== selected.imagePublicId
            ? { image: image.url, imagePublicId: image.publicId }
            : {}),
        });
        toast.success('Category updated');
      }
      setMode(null);
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The category could not be saved.');
    } finally {
      setIsSaving(false);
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
              <RefreshCw aria-hidden="true" />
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
          onChange={setDraftQuery}
          onSubmit={applySearch}
          placeholder="Search categories by name"
          ariaLabel="Search categories"
        />
        <ListFilters>
          <Select
            aria-label="Filter categories by state"
            value={activeFilter}
            onChange={(event) => {
              setActiveFilter(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-36"
          >
            <option value="">All states</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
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
            <Table className="min-w-[38rem]">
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
                        <Image
                          src={category.image}
                          alt=""
                          width={36}
                          height={36}
                          unoptimized
                          className="size-9 rounded-lg border border-border/70 object-cover"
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
                      <ActiveBadge isActive={category.isActive} />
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
                            {category.isActive ? 'Deactivate' : 'Activate'}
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
                    <Image
                      src={category.image}
                      alt=""
                      width={40}
                      height={40}
                      unoptimized
                      className="size-10 shrink-0 rounded-lg border border-border/70 object-cover"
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
                      {category.isActive ? 'Deactivate' : 'Activate'}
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
              <Image
                src={selected.image}
                alt=""
                width={320}
                height={160}
                unoptimized
                className="h-36 w-full rounded-xl border border-border/70 object-cover"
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
                    value={form.name}
                    maxLength={120}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, name: event.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <label htmlFor="category-price" className="text-sm font-medium">
                    Price per kg (BDT)
                  </label>
                  <Input
                    id="category-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.pricePerKg}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, pricePerKg: event.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <label htmlFor="category-description" className="text-sm font-medium">
                    Description
                  </label>
                  <Textarea
                    id="category-description"
                    rows={3}
                    maxLength={2000}
                    value={form.description}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, description: event.target.value }))
                    }
                  />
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
                    value={form.isActive ? 'active' : 'inactive'}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        isActive: event.target.value === 'active',
                      }))
                    }
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMode(null)}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
                <Button type="button" onClick={() => void save()} disabled={isSaving}>
                  {isSaving ? 'Saving…' : mode === 'create' ? 'Create category' : 'Save changes'}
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



