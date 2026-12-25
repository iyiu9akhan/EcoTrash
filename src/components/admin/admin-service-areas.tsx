'use client';

import { MapPinned, MoreHorizontal, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  createServiceArea,
  deleteServiceArea,
  listServiceAreas,
  updateServiceArea,
} from '@/lib/admin';
import { ApiError } from '@/lib/api-client';
import type { ApiServiceArea } from '@/lib/catalog';
import { formatDhakaDateTime } from '@/lib/format';
import { useApiResource } from '@/lib/use-api-resource';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const PAGE_SIZE = 10;

type DialogMode = 'create' | 'edit' | 'view' | null;

interface AreaFormState {
  name: string;
  code: string;
  city: string;
  description: string;
  isActive: boolean;
}

const EMPTY_FORM: AreaFormState = {
  name: '',
  code: '',
  city: '',
  description: '',
  isActive: true,
};

export function AdminServiceAreas() {
  const [draftQuery, setDraftQuery] = useState('');
  const query = useDebouncedValue(draftQuery);
  const [activeFilter, setActiveFilter] = useState('');
  const [sort, setSort] = useState('name');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const [mode, setMode] = useState<DialogMode>(null);
  const [selected, setSelected] = useState<ApiServiceArea | null>(null);
  const [form, setForm] = useState<AreaFormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiServiceArea | null>(null);

  const resource = useApiResource(
    (signal) =>
      listServiceAreas(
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
    `admin-areas:${query}:${activeFilter}:${sort}:${order}:${page}`,
  );

  const areas = resource.data?.serviceAreas ?? [];

  function openCreate(): void {
    setSelected(null);
    setForm(EMPTY_FORM);
    setMode('create');
  }

  function openView(area: ApiServiceArea): void {
    setSelected(area);
    setMode('view');
  }

  function openEdit(area: ApiServiceArea): void {
    setSelected(area);
    setForm({
      name: area.name,
      code: area.code,
      city: area.city ?? '',
      description: area.description ?? '',
      isActive: area.isActive,
    });
    setMode('edit');
  }

  async function save(): Promise<void> {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error('Name and code are required.');
      return;
    }
    if (!form.city.trim()) {
      toast.error('City / District is required.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim(),
        city: form.city.trim(),
        description: form.description.trim(),
        isActive: form.isActive,
      };
      if (mode === 'create') {
        await createServiceArea(payload);
        toast.success('Service area created');
      } else if (mode === 'edit' && selected) {
        await updateServiceArea(selected.id, payload);
        toast.success('Service area updated');
      }
      setMode(null);
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The service area could not be saved.');
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(area: ApiServiceArea): Promise<void> {
    setPendingId(area.id);
    try {
      await updateServiceArea(area.id, { isActive: !area.isActive });
      toast.success(area.isActive ? 'Service area deactivated' : 'Service area activated');
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The service area could not be updated.');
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
      await deleteServiceArea(deleteTarget.id);
      toast.success('Service area deleted');
      setDeleteTarget(null);
      resource.reload();
    } catch (cause) {
      toast.error(
        cause instanceof ApiError
          ? cause.message
          : 'The service area could not be deleted. Deactivate it instead.',
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Admin"
        title="Service areas"
        description="Pickup zones for Dhaka. Only active areas can be selected on new customer requests, and referenced areas are deactivated rather than deleted."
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
              New service area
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
          placeholder="Search by name or code"
          ariaLabel="Search service areas"
        />
        <ListFilters>
          <Select
            aria-label="Filter service areas by state"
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
            aria-label="Sort service areas"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-40"
          >
            <option value="name">Sort: Name</option>
            <option value="code">Sort: Code</option>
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
        <DashboardLoading label="Loading service areas…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : areas.length === 0 ? (
        <DashboardEmpty
          icon={MapPinned}
          title="No service areas match"
          description="Create a service area or clear the search and filters."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table aria-label="Service areas" className="min-w-[36rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Area</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>City / District</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {areas.map((area) => (
                  <TableRow key={area.id}>
                    <TableCell>
                      <p className="font-medium">{area.name}</p>
                      {area.description ? (
                        <p className="max-w-80 truncate text-xs text-muted-foreground">
                          {area.description}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{area.code}</TableCell>
                    <TableCell className="text-muted-foreground">{area.city ?? '—'}</TableCell>
                    <TableCell>
                      <ActiveBadge isActive={area.isActive} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {area.updatedAt ? formatDhakaDateTime(area.updatedAt) : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${area.name}`}
                          >
                            <MoreHorizontal aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openView(area)}>
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => openEdit(area)}>
                            <Pencil aria-hidden="true" />
                            Edit area
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => void toggleActive(area)}
                            disabled={pendingId === area.id}
                          >
                            {area.isActive ? 'Deactivate' : 'Activate'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setDeleteTarget(area)}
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
            {areas.map((area) => (
              <MobileRecordCard
                key={area.id}
                title={area.name}
                subtitle={
                  area.description ? (
                    <span className="line-clamp-2">{area.description}</span>
                  ) : undefined
                }
                badge={<ActiveBadge isActive={area.isActive} />}
                meta={
                  <>
                    <MobileRecordField label="Code">
                      <span className="font-mono text-xs">{area.code}</span>
                    </MobileRecordField>
                    <MobileRecordField label="Updated" className="col-span-2">
                      {area.updatedAt ? formatDhakaDateTime(area.updatedAt) : '—'}
                    </MobileRecordField>
                  </>
                }
                actions={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openView(area)}
                    >
                      View
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(area)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void toggleActive(area)}
                      disabled={pendingId === area.id}
                    >
                      {area.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteTarget(area)}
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
        label="service area"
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
                ? 'New service area'
                : mode === 'edit'
                  ? 'Edit service area'
                  : (selected?.name ?? 'Service area details')}
            </DialogTitle>
            <DialogDescription>
              {mode === 'view'
                ? 'Read-only details for this Dhaka pickup zone.'
                : 'Active areas are selectable on new customer pickup requests. Existing requests keep their stored area reference.'}
            </DialogDescription>
          </DialogHeader>

          {mode === 'view' && selected ? (
            <div className="grid gap-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <DetailField label="Name">{selected.name}</DetailField>
                <DetailField label="Code">{selected.code}</DetailField>
                <DetailField label="City / District">{selected.city ?? 'Not set'}</DetailField>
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
                  Edit area
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <label htmlFor="area-name" className="text-sm font-medium">
                    Name
                  </label>
                  <Input
                    id="area-name"
                    value={form.name}
                    maxLength={120}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, name: event.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <label htmlFor="area-code" className="text-sm font-medium">
                    Code
                  </label>
                  <Input
                    id="area-code"
                    value={form.code}
                    maxLength={32}
                    placeholder="DOWNTOWN"
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, code: event.target.value }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Letters, digits, underscores and hyphens. Stored uppercase and unique.
                  </p>
                </div>
                <div className="grid gap-2">
                  <label htmlFor="area-city" className="text-sm font-medium">
                    City / District
                  </label>
                  <Input
                    id="area-city"
                    required
                    value={form.city}
                    maxLength={120}
                    placeholder="Dhaka"
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, city: event.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <label htmlFor="area-description" className="text-sm font-medium">
                    Description
                  </label>
                  <Textarea
                    id="area-description"
                    rows={3}
                    maxLength={1000}
                    value={form.description}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, description: event.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <label htmlFor="area-active" className="text-sm font-medium">
                    State
                  </label>
                  <Select
                    id="area-active"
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
                  {isSaving ? 'Saving…' : mode === 'create' ? 'Create area' : 'Save changes'}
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
        title="Delete this service area?"
        description="Deletion is only allowed when no center, operator or request references the area. Otherwise deactivate it."
        confirmLabel="Delete area"
        onConfirm={() => void confirmDelete()}
        isPending={pendingId === deleteTarget?.id}
      />
    </div>
  );
}



