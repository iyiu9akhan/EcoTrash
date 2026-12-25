'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, MoreHorizontal, Pencil, Plus, RefreshCw, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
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
  createOperatorAccount,
  deactivateOperator,
  getOperator,
  listOperators,
  operatorDisplayLabel,
  listRecyclingCenters,
  listServiceAreas,
  updateOperator,
  type OperatorAssignedRequest,
  type OperatorStatistics,
} from '@/lib/admin';
import { ApiError, type ApiUser } from '@/lib/api-client';
import {
  createOperatorFormSchema,
  type OperatorFormValues,
} from '@/lib/form-schemas';
import { normalizeBangladeshPhone } from '@/lib/phone';
import { useApiResource } from '@/lib/use-api-resource';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const PAGE_SIZE = 10;

type DialogMode = 'create' | 'edit' | 'view' | null;

const EMPTY_FORM: OperatorFormValues = {
  name: '',
  email: '',
  password: '',
  phone: '',
  serviceAreaId: '',
  recyclingCenterId: '',
  isActive: true,
};

function operatorLabel(operator: ApiUser): string {
  return operatorDisplayLabel(operator);
}

export function AdminOperators() {
  const [draftQuery, setDraftQuery] = useState('');
  const query = useDebouncedValue(draftQuery);
  const [activeFilter, setActiveFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [centerFilter, setCenterFilter] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [mode, setMode] = useState<DialogMode>(null);
  const [selected, setSelected] = useState<ApiUser | null>(null);
  const form = useForm<OperatorFormValues>({
    resolver: zodResolver(createOperatorFormSchema(mode === 'create' ? 'create' : 'edit')),
    mode: 'onTouched',
    defaultValues: EMPTY_FORM,
  });
  const formErrors = form.formState.errors;
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<ApiUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiUser | null>(null);
  const [operatorDetail, setOperatorDetail] = useState<{
    statistics: OperatorStatistics | null;
    assignedRequests: OperatorAssignedRequest[];
  } | null>(null);

  const resource = useApiResource(
    (signal) =>
      listOperators(
        {
          page,
          limit: PAGE_SIZE,
          ...(query ? { q: query } : {}),
          ...(activeFilter ? { isActive: activeFilter === 'active' } : {}),
          ...(areaFilter ? { serviceAreaId: areaFilter } : {}),
          ...(centerFilter ? { recyclingCenterId: centerFilter } : {}),
          sort,
          order,
        },
        signal,
      ),
    `admin-operators:${query}:${activeFilter}:${areaFilter}:${centerFilter}:${sort}:${order}:${page}`,
  );
  const areasResource = useApiResource(
    (signal) => listServiceAreas({ limit: 100, sort: 'name', order: 'asc' }, signal),
    'admin-operator-areas',
  );
  const centersResource = useApiResource(
    (signal) => listRecyclingCenters({ limit: 100, sort: 'name', order: 'asc' }, signal),
    'admin-operator-centers',
  );

  const operators = resource.data?.operators ?? [];
  const areas = areasResource.data?.serviceAreas ?? [];
  const centers = centersResource.data?.recyclingCenters ?? [];
  const areaName = (id: string | null) =>
    id ? (areas.find((area) => area.id === id)?.name ?? 'Assigned area') : 'No area';
  const centerName = (id: string | null) =>
    id ? (centers.find((center) => center.id === id)?.name ?? 'Assigned center') : 'No center';
  const watchedServiceAreaId = useWatch({ control: form.control, name: 'serviceAreaId' });
  const centerOptions = watchedServiceAreaId
    ? centers.filter((center) => center.serviceAreaId === watchedServiceAreaId)
    : centers;

  function openCreate(): void {
    setSelected(null);
    form.reset(EMPTY_FORM);
    setMode('create');
  }

  function openView(operator: ApiUser): void {
    setSelected(operator);
    setMode('view');
    setOperatorDetail(null);
    void getOperator(operator.id)
      .then((detail) =>
        setOperatorDetail({
          statistics: detail.statistics ?? null,
          assignedRequests: detail.assignedRequests ?? [],
        }),
      )
      .catch(() => setOperatorDetail({ statistics: null, assignedRequests: [] }));
  }

  function openEdit(operator: ApiUser): void {
    setSelected(operator);
    form.reset({
      name: operator.name ?? '',
      email: '',
      password: '',
      phone: operator.phone ?? '',
      serviceAreaId: operator.serviceAreaId ?? '',
      recyclingCenterId: operator.recyclingCenterId ?? '',
      isActive: operator.isActive,
    });
    setMode('edit');
  }

  async function save(values: OperatorFormValues): Promise<void> {
    try {
      // 01... input is normalized to E.164 only at the API boundary.
      const phone = normalizeBangladeshPhone(values.phone);
      if (mode === 'create') {
        await createOperatorAccount({
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          phone,
          ...(values.serviceAreaId ? { serviceAreaId: values.serviceAreaId } : {}),
          ...(values.recyclingCenterId ? { recyclingCenterId: values.recyclingCenterId } : {}),
        });
        toast.success('Operator account created');
      } else if (mode === 'edit' && selected) {
        await updateOperator(selected.id, {
          ...(values.name.trim() ? { name: values.name.trim() } : {}),
          phone: phone ? phone : null,
          serviceAreaId: values.serviceAreaId ? values.serviceAreaId : null,
          recyclingCenterId: values.recyclingCenterId ? values.recyclingCenterId : null,
          isActive: values.isActive,
        });
        toast.success('Operator updated');
      }
      setMode(null);
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The operator could not be saved.');
    }
  }

  async function activate(operator: ApiUser): Promise<void> {
    setPendingId(operator.id);
    try {
      await updateOperator(operator.id, { isActive: true });
      toast.success('Operator activated');
      resource.reload();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'The operator could not be activated.');
    } finally {
      setPendingId(null);
    }
  }

  async function confirmDeactivate(): Promise<void> {
    if (!deactivateTarget) {
      return;
    }
    setPendingId(deactivateTarget.id);
    try {
      const result = await deactivateOperator(deactivateTarget.id);
      toast.success(result.deleted ? 'Operator deleted' : 'Operator deactivated');
      setDeactivateTarget(null);
      resource.reload();
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'The operator could not be deactivated.',
      );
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
      const result = await deactivateOperator(deleteTarget.id);
      toast.success(
        result.deleted
          ? 'Unused operator deleted'
          : 'Operator has collection records, so it was deactivated instead',
      );
      setDeleteTarget(null);
      setMode(null);
      resource.reload();
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'The operator could not be deleted.',
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Admin"
        title="Operators"
        description="Create OPERATOR accounts and manage their service-area and recycling-center assignments. Unused operators can be deleted; operators with collection history are deactivated so records stay intact."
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
              New operator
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
          placeholder="Search by name, email, phone or auth user id"
          ariaLabel="Search operators"
        />
        <ListFilters>
          <Select
            aria-label="Filter operators by state"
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
            aria-label="Filter operators by service area"
            value={areaFilter}
            onChange={(event) => {
              setAreaFilter(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-44"
          >
            <option value="">All areas</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter operators by recycling center"
            value={centerFilter}
            onChange={(event) => {
              setCenterFilter(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-48"
          >
            <option value="">All centers</option>
            {centers.map((center) => (
              <option key={center.id} value={center.id}>
                {center.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Sort operators"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-44"
          >
            <option value="createdAt">Sort: Created</option>
            <option value="updatedAt">Sort: Updated</option>
            <option value="isActive">Sort: Active state</option>
            <option value="phone">Sort: Phone</option>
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
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </Select>
        </ListFilters>
      </ListToolbar>

      {resource.isLoading ? (
        <DashboardLoading label="Loading operators…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : operators.length === 0 ? (
        <DashboardEmpty
          icon={UserRound}
          title="No operators match"
          description="Create an operator account or clear the search and filters."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table aria-label="Operator accounts" className="min-w-[38rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Operator</TableHead>
                  <TableHead>Service area</TableHead>
                  <TableHead>Recycling center</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {operators.map((operator) => (
                  <TableRow key={operator.id}>
                    <TableCell>
                      <p className="font-medium">{operatorLabel(operator)}</p>
                      {operator.email ? (
                        <p className="max-w-56 truncate text-xs text-muted-foreground" title={operator.email}>
                          {operator.email}
                        </p>
                      ) : null}
                      <p className="text-xs text-muted-foreground">
                        {operator.phone ?? 'No phone on file'}
                      </p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {areaName(operator.serviceAreaId)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {centerName(operator.recyclingCenterId)}
                    </TableCell>
                    <TableCell>
                      <ActiveBadge isActive={operator.isActive} />
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${operatorLabel(operator)}`}
                          >
                            <MoreHorizontal aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openView(operator)}>
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => openEdit(operator)}>
                            <Pencil aria-hidden="true" />
                            Edit operator
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {operator.isActive ? (
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => setDeactivateTarget(operator)}
                            >
                              Deactivate
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onSelect={() => void activate(operator)}
                              disabled={pendingId === operator.id}
                            >
                              Activate
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setDeleteTarget(operator)}
                          >
                            <Trash2 aria-hidden="true" />
                            Delete operator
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
            {operators.map((operator) => (
              <MobileRecordCard
                key={operator.id}
                title={operatorLabel(operator)}
                subtitle={
                  <span className="block truncate" title={operator.email ?? undefined}>
                    {operator.email ?? operator.phone ?? 'No contact on file'}
                  </span>
                }
                badge={<ActiveBadge isActive={operator.isActive} />}
                meta={
                  <>
                    <MobileRecordField label="Service area">
                      {areaName(operator.serviceAreaId)}
                    </MobileRecordField>
                    <MobileRecordField label="Recycling center">
                      {centerName(operator.recyclingCenterId)}
                    </MobileRecordField>
                  </>
                }
                actions={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openView(operator)}
                    >
                      View
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(operator)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    {operator.isActive ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeactivateTarget(operator)}
                      >
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void activate(operator)}
                        disabled={pendingId === operator.id}
                      >
                        Activate
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteTarget(operator)}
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
        label="operator"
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
                ? 'New operator account'
                : mode === 'edit'
                  ? 'Edit operator'
                  : 'Operator details'}
            </DialogTitle>
            <DialogDescription>
              Operators are always created with the OPERATOR role; there is no public role
              selector. Assignments must keep the recycling center inside the service area.
            </DialogDescription>
          </DialogHeader>

          {mode === 'view' && selected ? (
            <div className="grid gap-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <DetailField label="Full name">{selected.name ?? 'Not set'}</DetailField>
                <DetailField label="State">
                  <ActiveBadge isActive={selected.isActive} />
                </DetailField>
                <DetailField label="Email">{selected.email ?? 'Not set'}</DetailField>
                <DetailField label="Phone">{selected.phone ?? 'Not set'}</DetailField>
                <DetailField label="Service area">
                  {areaName(selected.serviceAreaId)}
                </DetailField>
                <DetailField label="Recycling center">
                  {centerName(selected.recyclingCenterId)}
                </DetailField>
              </dl>
              {operatorDetail?.statistics ? (
                <>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    <DetailField label="Assigned requests">
                      {operatorDetail.statistics.assignedRequests}
                    </DetailField>
                    <DetailField label="Completed requests">
                      {operatorDetail.statistics.completedRequests}
                    </DetailField>
                    <DetailField label="Collected weight">
                      {operatorDetail.statistics.collectedWeightKg} kg
                    </DetailField>
                    <DetailField label="Recycled weight">
                      {operatorDetail.statistics.recyclableWeightKg} kg
                    </DetailField>
                    <DetailField label="Non-recyclable weight">
                      {operatorDetail.statistics.nonRecyclableWeightKg} kg
                    </DetailField>
                  </dl>
                  <div>
                    <p className="text-sm font-medium">Recent assigned requests</p>
                    {operatorDetail.assignedRequests.length > 0 ? (
                      <ul className="mt-2 grid gap-1.5 text-sm">
                        {operatorDetail.assignedRequests.map((assigned) => (
                          <li
                            key={assigned.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/40 px-3 py-2"
                          >
                            <a
                              href={`/admin/requests/${assigned.id}`}
                              className="font-medium text-primary hover:underline"
                            >
                              {assigned.requestNumber ?? assigned.id.slice(-8).toUpperCase()}
                            </a>
                            <span className="text-muted-foreground">{assigned.status}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-muted-foreground">
                        No assigned requests yet.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Loading collection statistics…</p>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMode(null)}>
                  Close
                </Button>
                <Button type="button" onClick={() => openEdit(selected)}>
                  <Pencil aria-hidden="true" />
                  Edit operator
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <label htmlFor="operator-name" className="text-sm font-medium">
                    Full name
                  </label>
                  <Input
                    id="operator-name"
                    maxLength={120}
                    aria-invalid={formErrors.name ? true : undefined}
                    {...form.register('name')}
                  />
                  {formErrors.name ? (
                    <p className="text-xs text-destructive">{formErrors.name.message}</p>
                  ) : null}
                </div>
                {mode === 'create' ? (
                  <>
                    <div className="grid gap-2">
                      <label htmlFor="operator-email" className="text-sm font-medium">
                        Email
                      </label>
                      <Input
                        id="operator-email"
                        type="email"
                        aria-invalid={formErrors.email ? true : undefined}
                        {...form.register('email')}
                      />
                      {formErrors.email ? (
                        <p className="text-xs text-destructive">{formErrors.email.message}</p>
                      ) : null}
                    </div>
                    <div className="grid gap-2">
                      <label htmlFor="operator-password" className="text-sm font-medium">
                        Temporary password
                      </label>
                      <Input
                        id="operator-password"
                        type="password"
                        minLength={8}
                        aria-invalid={formErrors.password ? true : undefined}
                        {...form.register('password')}
                      />
                      {formErrors.password ? (
                        <p className="text-xs text-destructive">{formErrors.password.message}</p>
                      ) : null}
                    </div>
                  </>
                ) : null}

                <div className="grid gap-2">
                  <label htmlFor="operator-phone" className="text-sm font-medium">
                    Phone number
                  </label>
                  <Input
                    id="operator-phone"
                    placeholder="01700000000"
                    aria-invalid={formErrors.phone ? true : undefined}
                    {...form.register('phone')}
                  />
                  {formErrors.phone ? (
                    <p className="text-xs text-destructive">{formErrors.phone.message}</p>
                  ) : null}
                </div>

                <div className="grid gap-2">
                  <label htmlFor="operator-area" className="text-sm font-medium">
                    Service area
                  </label>
                  <Select
                    id="operator-area"
                    {...form.register('serviceAreaId', {
                      onChange: () => form.setValue('recyclingCenterId', ''),
                    })}
                  >
                    <option value="">No service area</option>
                    {areas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name} ({area.code})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="operator-center" className="text-sm font-medium">
                    Recycling center
                  </label>
                  <Select id="operator-center" {...form.register('recyclingCenterId')}>
                    <option value="">No recycling center</option>
                    {centerOptions.map((center) => (
                      <option key={center.id} value={center.id}>
                        {center.name} ({center.code})
                      </option>
                    ))}
                  </Select>
                  {watchedServiceAreaId && centerOptions.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No recycling centers are registered in this service area yet.
                    </p>
                  ) : null}
                </div>

                {mode === 'edit' ? (
                  <div className="grid gap-2">
                    <label htmlFor="operator-active" className="text-sm font-medium">
                      State
                    </label>
                    <Select
                      id="operator-active"
                      {...form.register('isActive', {
                        setValueAs: (value) => value === 'true',
                      })}
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </Select>
                  </div>
                ) : null}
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
                      ? 'Create operator'
                      : 'Save changes'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeactivateTarget(null);
          }
        }}
        title="Deactivate this operator?"
        description="The account keeps its history but can no longer sign in or be assigned to new requests. You can activate it again later."
        confirmLabel="Deactivate operator"
        onConfirm={() => void confirmDeactivate()}
        isPending={pendingId === deactivateTarget?.id}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
        title="Delete this operator?"
        description="Operators with no assigned requests are deleted permanently. Operators with collection records are only deactivated instead, so their history stays intact."
        confirmLabel="Delete operator"
        onConfirm={() => void confirmDelete()}
        isPending={pendingId === deleteTarget?.id}
      />
    </div>
  );
}


