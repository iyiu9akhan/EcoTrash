'use client';

import { MoreHorizontal, Pencil, Plus, Recycle, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { DashboardEmpty, DashboardError, DashboardLoading } from '@/components/dashboard/feedback';
import { ListFilters, ListSearchForm, ListToolbar } from '@/components/dashboard/list-toolbar';
import { MobileRecordCard, MobileRecordField, MobileRecordList } from '@/components/dashboard/mobile-record-card';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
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
import {
  createRecyclingCenter,
  deleteRecyclingCenter,
  listCategories,
  listRecyclingCenters,
  listServiceAreas,
  updateRecyclingCenter,
} from '@/lib/admin';
import { ApiError } from '@/lib/api-client';
import type { ApiRecyclingCenter } from '@/lib/catalog';
import { formatDhakaDateTime } from '@/lib/format';
import { normalizeBangladeshPhone } from '@/lib/phone';
import { useApiResource } from '@/lib/use-api-resource';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const PAGE_SIZE = 10;

type DialogMode = 'create' | 'edit' | 'view' | null;

interface CenterFormState {
  name: string;
  code: string;
  serviceAreaId: string;
  address: string;
  contactPhone: string;
  contactEmail: string;
  capacityKgPerDay: string;
  acceptedCategoryIds: string[];
  isActive: boolean;
}

const EMPTY_FORM: CenterFormState = {
  name: '',
  code: '',
  serviceAreaId: '',
  address: '',
  contactPhone: '',
  contactEmail: '',
  capacityKgPerDay: '',
  acceptedCategoryIds: [],
  isActive: true,
};

export function AdminCenters() {
  const [draftQuery, setDraftQuery] = useState('');
  const query = useDebouncedValue(draftQuery);
  const [activeFilter, setActiveFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sort, setSort] = useState('name');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const [mode, setMode] = useState<DialogMode>(null);
  const [selected, setSelected] = useState<ApiRecyclingCenter | null>(null);
  const [form, setForm] = useState<CenterFormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiRecyclingCenter | null>(null);

  const resource = useApiResource(
    (signal) =>
      listRecyclingCenters(
        {
          page,
          limit: PAGE_SIZE,
          ...(query ? { q: query } : {}),
          ...(activeFilter ? { isActive: activeFilter === 'active' } : {}),
          ...(areaFilter ? { serviceAreaId: areaFilter } : {}),
          ...(categoryFilter ? { categoryId: categoryFilter } : {}),
          sort,
          order,
        },
        signal,
      ),
    `admin-centers:${query}:${activeFilter}:${areaFilter}:${categoryFilter}:${sort}:${order}:${page}`,
  );
  const areasResource = useApiResource(
    (signal) => listServiceAreas({ limit: 100, sort: 'name', order: 'asc' }, signal),
    'admin-center-areas',
  );
  const categoriesResource = useApiResource(
    (signal) => listCategories({ limit: 100, sort: 'name', order: 'asc' }, signal),
    'admin-center-categories',
  );

  const centers = resource.data?.recyclingCenters ?? [];
  const areas = areasResource.data?.serviceAreas ?? [];
  const categories = categoriesResource.data?.categories ?? [];
  const areaName = (id: string) =>
    areas.find((area) => area.id === id)?.name ?? 'Unknown area';
  const categoryNames = (ids: string[]) =>
    ids.length === 0
      ? 'None'
      : ids
          .map((id) => categories.find((category) => category.id === id)?.name ?? 'Category')
          .join(', ');

  function openCreate(): void {
    setSelected(null);
    setForm(EMPTY_FORM);
    setMode('create');
  }

  function openView(center: ApiRecyclingCenter): void {
    setSelected(center);
    setMode('view');
  }

  function openEdit(center: ApiRecyclingCenter): void {
    setSelected(center);
    setForm({
      name: center.name,
      code: center.code,
      serviceAreaId: center.serviceAreaId,
      address: center.address,
      contactPhone: center.contactPhone ?? '',
      contactEmail: center.contactEmail ?? '',
      capacityKgPerDay:
        center.capacityKgPerDay === null || center.capacityKgPerDay === undefined
          ? ''
          : String(center.capacityKgPerDay),
      acceptedCategoryIds: [...center.acceptedCategoryIds],
      isActive: center.isActive,
    });
    setMode('edit');
  }

  function toggleCategory(categoryId: string, checked: boolean): void {
    setForm((previous) => ({
      ...previous,
      acceptedCategoryIds: checked
        ? [...new Set([...previous.acceptedCategoryIds, categoryId])]
        : previous.acceptedCategoryIds.filter((id) => id !== categoryId),
    }));
  }

  async function save(): Promise<void> {
    if (!form.name.trim() || !form.code.trim() || !form.serviceAreaId || !form.address.trim()) {
      toast.error('Name, code, service area and address are required.');
      return;
    }

    const capacity = form.capacityKgPerDay.trim() === '' ? null : Number(form.capacityKgPerDay);
    if (capacity !== null && (!Number.isFinite(capacity) || capacity < 0)) {
      toast.error('Enter a valid daily capacity or leave it empty.');
      return;
    }

    // 01... input is normalized to E.164 only at the API boundary.
    const contactPhone = normalizeBangladeshPhone(form.contactPhone);

    setIsSaving(true);
    try {
      if (mode === 'create') {
        await createRecyclingCenter({
          name: form.name.trim(),
          code: form.code.trim(),
          serviceAreaId: form.serviceAreaId,
          address: form.address.trim(),
          acceptedCategoryIds: form.acceptedCategoryIds,
          isActive: form.isActive,
          ...(contactPhone ? { contactPhone } : {}),
          ...(form.contactEmail.trim() ? { contactEmail: form.contactEmail.trim() } : {}),
          ...(capacity !== null ? { capacityKgPerDay: capacity } : {}),
        });
        toast.success('Recycling center created');
      } else if (mode === 'edit' && selected) {
        await updateRecyclingCenter(selected.id, {
          name: form.name.trim(),
          code: form.code.trim(),
          serviceAreaId: form.serviceAreaId,
          address: form.address.trim(),
          acceptedCategoryIds: form.acceptedCategoryIds,
          isActive: form.isActive,
          contactPhone: contactPhone ? contactPhone : null,
          contactEmail: form.contactEmail.trim() ? form.contactEmail.trim() : null,
          capacityKgPerDay: capacity,
        });
        toast.success('Recycling center updated');
      }
      setMode(null);
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The recycling center could not be saved.');
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(center: ApiRecyclingCenter): Promise<void> {
    setPendingId(center.id);
    try {
      await updateRecyclingCenter(center.id, { isActive: !center.isActive });
      toast.success(center.isActive ? 'Recycling center deactivated' : 'Recycling center activated');
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The recycling center could not be updated.');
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
      await deleteRecyclingCenter(deleteTarget.id);
      toast.success('Recycling center deleted');
      setDeleteTarget(null);
      resource.reload();
    } catch (cause) {
      toast.error(
        cause instanceof ApiError
          ? cause.message
          : 'The recycling center could not be deleted. Deactivate it instead.',
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Admin"
        title="Recycling centers"
        description="Dhaka facilities that receive collected materials. Referenced centers are deactivated instead of deleted so request and operator history stays intact."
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
              New center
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
          placeholder="Search by name, code or address"
          ariaLabel="Search recycling centers"
        />
        <ListFilters>
          <Select
            aria-label="Filter recycling centers by state"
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
            aria-label="Filter recycling centers by service area"
            value={areaFilter}
            onChange={(event) => {
              setAreaFilter(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-48"
          >
            <option value="">All service areas</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter recycling centers by accepted category"
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-48"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Sort recycling centers"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-44"
          >
            <option value="name">Sort: Name</option>
            <option value="code">Sort: Code</option>
            <option value="capacityKgPerDay">Sort: Capacity</option>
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
        <DashboardLoading label="Loading recycling centers…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : centers.length === 0 ? (
        <DashboardEmpty
          icon={Recycle}
          title="No recycling centers match"
          description="Create a center or clear the search and filters."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table aria-label="Recycling centers" className="min-w-[40rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Center</TableHead>
                  <TableHead>Service area</TableHead>
                  <TableHead>Accepted categories</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {centers.map((center) => (
                  <TableRow key={center.id}>
                    <TableCell>
                      <p className="font-medium">{center.name}</p>
                      <p className="max-w-64 truncate text-xs text-muted-foreground">
                        {center.address}
                      </p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {areaName(center.serviceAreaId)}
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">
                      {categoryNames(center.acceptedCategoryIds)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                      {center.capacityKgPerDay ? `${center.capacityKgPerDay} kg/day` : 'Not set'}
                    </TableCell>
                    <TableCell>
                      <ActiveBadge isActive={center.isActive} />
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${center.name}`}
                          >
                            <MoreHorizontal aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openView(center)}>
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => openEdit(center)}>
                            <Pencil aria-hidden="true" />
                            Edit center
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => void toggleActive(center)}
                            disabled={pendingId === center.id}
                          >
                            {center.isActive ? 'Deactivate' : 'Activate'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setDeleteTarget(center)}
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
            {centers.map((center) => (
              <MobileRecordCard
                key={center.id}
                title={center.name}
                subtitle={<span className="line-clamp-2">{center.address}</span>}
                badge={<ActiveBadge isActive={center.isActive} />}
                meta={
                  <>
                    <MobileRecordField label="Service area">
                      {areaName(center.serviceAreaId)}
                    </MobileRecordField>
                    <MobileRecordField label="Capacity">
                      {center.capacityKgPerDay ? `${center.capacityKgPerDay} kg/day` : 'Not set'}
                    </MobileRecordField>
                    <MobileRecordField label="Accepted categories" className="col-span-2">
                      {categoryNames(center.acceptedCategoryIds)}
                    </MobileRecordField>
                    <MobileRecordField label="Updated" className="col-span-2">
                      {center.updatedAt ? formatDhakaDateTime(center.updatedAt) : '—'}
                    </MobileRecordField>
                  </>
                }
                actions={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openView(center)}
                    >
                      View
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(center)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void toggleActive(center)}
                      disabled={pendingId === center.id}
                    >
                      {center.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteTarget(center)}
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
        label="recycling center"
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
                ? 'New recycling center'
                : mode === 'edit'
                  ? 'Edit recycling center'
                  : (selected?.name ?? 'Recycling center details')}
            </DialogTitle>
            <DialogDescription>
              {mode === 'view'
                ? 'Read-only details for this Dhaka facility.'
                : 'Centers belong to one service area and declare which waste categories they accept.'}
            </DialogDescription>
          </DialogHeader>

          {mode === 'view' && selected ? (
            <div className="grid gap-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <DetailField label="Name">{selected.name}</DetailField>
                <DetailField label="Code">{selected.code}</DetailField>
                <DetailField label="Service area">
                  {areaName(selected.serviceAreaId)}
                </DetailField>
                <DetailField label="State">
                  <ActiveBadge isActive={selected.isActive} />
                </DetailField>
                <DetailField label="Address">{selected.address}</DetailField>
                <DetailField label="Phone">{selected.contactPhone ?? 'Not set'}</DetailField>
                <DetailField label="Email">{selected.contactEmail ?? 'Not set'}</DetailField>
                <DetailField label="Capacity">
                  {selected.capacityKgPerDay ? `${selected.capacityKgPerDay} kg/day` : 'Not set'}
                </DetailField>
                <DetailField label="Accepted categories">
                  {categoryNames(selected.acceptedCategoryIds)}
                </DetailField>
                <DetailField label="Updated">
                  {selected.updatedAt ? formatDhakaDateTime(selected.updatedAt) : '—'}
                </DetailField>
              </dl>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMode(null)}>
                  Close
                </Button>
                <Button type="button" onClick={() => openEdit(selected)}>
                  <Pencil aria-hidden="true" />
                  Edit center
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <>
              <div className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <label htmlFor="center-name" className="text-sm font-medium">
                      Name
                    </label>
                    <Input
                      id="center-name"
                      value={form.name}
                      maxLength={160}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, name: event.target.value }))
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="center-code" className="text-sm font-medium">
                      Code
                    </label>
                    <Input
                      id="center-code"
                      value={form.code}
                      maxLength={32}
                      placeholder="RC-CENTRAL"
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, code: event.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="center-area" className="text-sm font-medium">
                    Service area
                  </label>
                  <Select
                    id="center-area"
                    value={form.serviceAreaId}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, serviceAreaId: event.target.value }))
                    }
                  >
                    <option value="">Select a service area</option>
                    {areas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name} ({area.code})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="center-address" className="text-sm font-medium">
                    Address
                  </label>
                  <Input
                    id="center-address"
                    value={form.address}
                    maxLength={500}
                    placeholder="27 Motijheel Commercial Area, Dhaka 1000"
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, address: event.target.value }))
                    }
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <label htmlFor="center-phone" className="text-sm font-medium">
                      Contact phone
                    </label>
                    <Input
                      id="center-phone"
                      value={form.contactPhone}
                      placeholder="01700000000"
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, contactPhone: event.target.value }))
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="center-email" className="text-sm font-medium">
                      Contact email
                    </label>
                    <Input
                      id="center-email"
                      type="email"
                      value={form.contactEmail}
                      placeholder="center@ecotrash.example"
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, contactEmail: event.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="center-capacity" className="text-sm font-medium">
                    Daily capacity (kg)
                  </label>
                  <Input
                    id="center-capacity"
                    type="number"
                    min={0}
                    value={form.capacityKgPerDay}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        capacityKgPerDay: event.target.value,
                      }))
                    }
                  />
                </div>

                <fieldset className="grid gap-2">
                  <legend className="text-sm font-medium">Accepted categories</legend>
                  <div className="grid max-h-48 gap-1 overflow-y-auto rounded-xl border border-border/70 p-3 sm:grid-cols-2">
                    {categories.map((category) => (
                      <label
                        key={category.id}
                        className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 text-sm hover:bg-muted/60"
                      >
                        <input
                          type="checkbox"
                          className="size-4 cursor-pointer accent-primary"
                          checked={form.acceptedCategoryIds.includes(category.id)}
                          onChange={(event) =>
                            toggleCategory(category.id, event.target.checked)
                          }
                        />
                        <span className="min-w-0 truncate">{category.name}</span>
                      </label>
                    ))}
                    {categories.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No categories available.</p>
                    ) : null}
                  </div>
                </fieldset>

                <div className="grid gap-2">
                  <label htmlFor="center-active" className="text-sm font-medium">
                    State
                  </label>
                  <Select
                    id="center-active"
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
                  {isSaving ? 'Saving…' : mode === 'create' ? 'Create center' : 'Save changes'}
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
        title="Delete this recycling center?"
        description="Deletion is only allowed when no operator or request references the center. Otherwise deactivate it."
        confirmLabel="Delete center"
        onConfirm={() => void confirmDelete()}
        isPending={pendingId === deleteTarget?.id}
      />
    </div>
  );
}



