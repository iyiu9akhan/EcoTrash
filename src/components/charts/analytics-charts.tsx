'use client';

import { CheckCircle2, ClipboardList, Recycle, Wallet } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartFrame } from '@/components/charts/chart-frame';
import { DashboardError } from '@/components/dashboard/feedback';
import { Metric } from '@/components/dashboard/panel';
import { Skeleton } from '@/components/ui/skeleton';
import type { Analytics, AnalyticsSummary } from '@/lib/analytics';
import { formatBdt, formatBdtCompact, formatKg } from '@/lib/format';
import { requestStatusLabel } from '@/lib/requests';

interface ChartStateProps {
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

const AXIS_TICK = { fontSize: 11, fill: 'var(--muted-foreground)' };
const GRID_STROKE = 'var(--border)';
const TOOLTIP_STYLE = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: '0.75rem',
  fontSize: 12,
  color: 'var(--foreground)',
};
const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

function monthShortLabel(month: string): string {
  const [year, value] = month.split('-');
  if (!year || !value) {
    return month;
  }
  const date = new Date(Date.UTC(Number(year), Number(value) - 1, 1));
  if (Number.isNaN(date.getTime())) {
    return month;
  }
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(date);
}

function monthLongLabel(month: string): string {
  const [year, value] = month.split('-');
  if (!year || !value) {
    return month;
  }
  const date = new Date(Date.UTC(Number(year), Number(value) - 1, 1));
  if (Number.isNaN(date.getTime())) {
    return month;
  }
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function truncate(value: string, max = 18): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function kgTick(value: number): string {
  return `${new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value)} kg`;
}

function summarizeCounts(rows: { label: string; count: number }[]): string {
  const nonZero = rows.filter((row) => row.count > 0);
  if (nonZero.length === 0) {
    return 'No requests recorded.';
  }
  return `Counts: ${nonZero.map((row) => `${row.label} ${row.count}`).join(', ')}.`;
}

// ------------------------------------------------------------- snapshot

export function AnalyticsSnapshot({
  summary,
  isLoading,
  error,
  onRetry,
}: {
  summary: AnalyticsSummary | undefined;
} & ChartStateProps) {
  if (error) {
    return <DashboardError message={error} onRetry={onRetry} />;
  }

  if (isLoading || !summary) {
    return (
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric
        label="Collected waste"
        value={formatKg(summary.collectedWeightKg)}
        detail={`Actual weighed pickups · ${formatKg(summary.unclassifiedWeightKg)} not yet classified`}
        icon={Recycle}
      />
      <Metric
        label="Recycled"
        value={formatKg(summary.recyclableWeightKg)}
        detail="Recyclable weight recorded at processing"
        icon={CheckCircle2}
      />
      <Metric
        label="Non-recyclable"
        value={formatKg(summary.nonRecyclableWeightKg)}
        detail="Non-recyclable weight recorded at processing"
        icon={ClipboardList}
      />
      <Metric
        label="Verified revenue"
        value={formatBdt(summary.revenue)}
        detail={`${summary.paymentCount} verified PAID payment${
          summary.paymentCount === 1 ? '' : 's'
        }`}
        icon={Wallet}
      />
    </div>
  );
}

// ------------------------------------------------------ status distribution

export function StatusDistributionChart({
  data,
  isLoading,
  error,
  onRetry,
}: { data: Analytics['statusDistribution'] } & ChartStateProps) {
  const rows = data.map((row) => ({
    label: requestStatusLabel(row.status),
    count: row.count,
  }));
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <ChartFrame
      title="Request status distribution"
      description="Every request in scope, grouped by its current lifecycle status."
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={total === 0}
      emptyTitle="No requests in scope"
      emptyDescription="Status counts appear as soon as a request exists for this account."
      summary={summarizeCounts(rows)}
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
          accessibilityLayer
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_STROKE} />
          <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} />
          <YAxis type="category" dataKey="label" width={128} tick={AXIS_TICK} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => [`${Number(value)} request(s)`, 'Count']}
          />
          <Bar
            dataKey="count"
            name="Requests"
            fill="var(--chart-1)"
            radius={[0, 6, 6, 0]}
            maxBarSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

// ---------------------------------------------------------- waste by category

export function WasteByCategoryChart({
  data,
  isLoading,
  error,
  onRetry,
}: { data: Analytics['wasteByCategory'] } & ChartStateProps) {
  const rows = data.slice(0, 8);

  return (
    <ChartFrame
      title="Collected waste by category"
      description="Actual kilograms recorded at collection, grouped by waste category."
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={rows.length === 0}
      emptyTitle="No collected waste yet"
      emptyDescription="Category totals appear after an operator captures real weights."
      summary={
        rows.length > 0
          ? `Totals: ${rows
              .map((row) => `${row.categoryName} ${formatKg(row.weightKg)}`)
              .join(', ')}.`
          : undefined
      }
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
          accessibilityLayer
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_STROKE} />
          <XAxis type="number" tick={AXIS_TICK} tickFormatter={(value) => kgTick(Number(value))} />
          <YAxis
            type="category"
            dataKey="categoryName"
            width={118}
            tick={AXIS_TICK}
            tickFormatter={(value) => truncate(String(value))}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => [formatKg(Number(value)), 'Collected']}
          />
          <Bar
            dataKey="weightKg"
            name="Collected"
            fill="var(--chart-2)"
            radius={[0, 6, 6, 0]}
            maxBarSize={20}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

// -------------------------------------------------------------- recycling split

export function RecyclingSplitChart({
  data,
  isLoading,
  error,
  onRetry,
}: { data: Analytics['recyclingSplit'] } & ChartStateProps) {
  const slices = [
    { name: 'Recyclable', value: data.recyclableWeightKg, color: CHART_COLORS[0] },
    { name: 'Non-recyclable', value: data.nonRecyclableWeightKg, color: CHART_COLORS[2] },
    { name: 'Not yet classified', value: data.unclassifiedWeightKg, color: CHART_COLORS[3] },
  ].filter((slice) => slice.value > 0);

  return (
    <ChartFrame
      title="Recyclable vs non-recyclable"
      description="How collected weight was split when recycling records were saved."
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={data.collectedWeightKg <= 0}
      emptyTitle="No collected weight yet"
      emptyDescription="The split appears once collection weights are captured."
      summary={
        slices.length > 0
          ? `Split: ${slices.map((slice) => `${slice.name} ${formatKg(slice.value)}`).join(', ')}.`
          : undefined
      }
      height={260}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart accessibilityLayer>
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={2}
            strokeWidth={0}
          >
            {slices.map((slice) => (
              <Cell key={slice.name} fill={slice.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => [formatKg(Number(value)), 'Weight']}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => (
              <span className="text-xs text-muted-foreground">{String(value)}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

// ------------------------------------------------------- monthly collections

export function MonthlyCollectionsChart({
  data,
  isLoading,
  error,
  onRetry,
}: { data: Analytics['monthlyCollections'] } & ChartStateProps) {
  return (
    <ChartFrame
      title="Monthly collections"
      description="Actual collected kilograms per month (Asia/Dhaka)."
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={data.length === 0}
      emptyTitle="No collections recorded"
      emptyDescription="Monthly totals appear after pickup weights are captured."
      summary={
        data.length > 0
          ? `Months: ${data
              .map((row) => `${monthLongLabel(row.month)} ${formatKg(row.weightKg)}`)
              .join(', ')}.`
          : undefined
      }
      height={260}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
          accessibilityLayer
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_STROKE} />
          <XAxis dataKey="month" tick={AXIS_TICK} tickFormatter={(value) => monthShortLabel(String(value))} />
          <YAxis tick={AXIS_TICK} width={54} tickFormatter={(value) => kgTick(Number(value))} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(label) => monthLongLabel(String(label))}
            formatter={(value) => [formatKg(Number(value)), 'Collected']}
          />
          <Area
            type="monotone"
            dataKey="weightKg"
            name="Collected"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="var(--chart-1)"
            fillOpacity={0.18}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

// ------------------------------------------------------------ monthly requests

export function MonthlyRequestsChart({
  data,
  isLoading,
  error,
  onRetry,
}: { data: Analytics['monthlyRequests'] } & ChartStateProps) {
  return (
    <ChartFrame
      title="Monthly requests"
      description="Pickup requests created per month (Asia/Dhaka)."
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={data.length === 0}
      emptyTitle="No requests yet"
      emptyDescription="Monthly request totals appear after customers submit pickup requests."
      summary={
        data.length > 0
          ? `Requests: ${data
              .map((row) => `${monthLongLabel(row.month)} ${row.requestCount}`)
              .join(', ')}.`
          : undefined
      }
      height={260}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }} accessibilityLayer>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_STROKE} />
          <XAxis dataKey="month" tick={AXIS_TICK} tickFormatter={(value) => monthShortLabel(String(value))} />
          <YAxis tick={AXIS_TICK} width={44} allowDecimals={false} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(label) => monthLongLabel(String(label))}
            formatter={(value) => [Number(value), 'Requests']}
          />
          <Bar
            dataKey="requestCount"
            name="Requests"
            fill="var(--chart-2)"
            radius={[6, 6, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

// ------------------------------------------------------------ monthly revenue

export function MonthlyRevenueChart({
  data,
  isLoading,
  error,
  onRetry,
}: { data: Analytics['monthlyRevenue'] } & ChartStateProps) {
  return (
    <ChartFrame
      title="Monthly revenue"
      description="Verified successful payments only, grouped by paid month."
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={data.length === 0}
      emptyTitle="No verified revenue yet"
      emptyDescription="Revenue counts only PAID payments, never estimates or pending attempts."
      summary={
        data.length > 0
          ? `Revenue: ${data
              .map((row) => `${monthLongLabel(row.month)} ${formatBdt(row.revenue)}`)
              .join(', ')}.`
          : undefined
      }
      height={260}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }} accessibilityLayer>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_STROKE} />
          <XAxis dataKey="month" tick={AXIS_TICK} tickFormatter={(value) => monthShortLabel(String(value))} />
          <YAxis tick={AXIS_TICK} width={58} tickFormatter={(value) => formatBdtCompact(Number(value))} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(label) => monthLongLabel(String(label))}
            formatter={(value) => [formatBdt(Number(value)), 'Revenue']}
          />
          <Bar
            dataKey="revenue"
            name="Revenue"
            fill="var(--chart-3)"
            radius={[6, 6, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

// --------------------------------------------------------- area collections

export function AreaCollectionsChart({
  data,
  isLoading,
  error,
  onRetry,
}: { data: Analytics['areaCollections'] } & ChartStateProps) {
  const rows = data.slice(0, 8);

  return (
    <ChartFrame
      title="Area-wise collection"
      description="Actual collected kilograms per service area."
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={rows.length === 0}
      emptyTitle="No area totals yet"
      emptyDescription="Area totals appear once collected requests exist."
      summary={
        rows.length > 0
          ? `Areas: ${rows.map((row) => `${row.name} ${formatKg(row.weightKg)}`).join(', ')}.`
          : undefined
      }
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
          accessibilityLayer
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_STROKE} />
          <XAxis type="number" tick={AXIS_TICK} tickFormatter={(value) => kgTick(Number(value))} />
          <YAxis
            type="category"
            dataKey="name"
            width={128}
            tick={AXIS_TICK}
            tickFormatter={(value) => truncate(String(value))}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => [formatKg(Number(value)), 'Collected']}
          />
          <Bar
            dataKey="weightKg"
            name="Collected"
            fill="var(--chart-5)"
            radius={[0, 6, 6, 0]}
            maxBarSize={20}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

// ----------------------------------------------------- center performance

export function CenterPerformanceChart({
  data,
  isLoading,
  error,
  onRetry,
}: { data: Analytics['centerPerformance'] } & ChartStateProps) {
  const rows = data.slice(0, 8);

  return (
    <ChartFrame
      title="Recycling-center performance"
      description="Processed weight per center, split into recyclable and non-recyclable."
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={rows.length === 0}
      emptyTitle="No processing records yet"
      emptyDescription="Center totals appear after recycling weights are recorded."
      summary={
        rows.length > 0
          ? `Centers: ${rows
              .map(
                (row) =>
                  `${row.name} recyclable ${formatKg(row.recyclableWeightKg)}, non-recyclable ${formatKg(row.nonRecyclableWeightKg)}`,
              )
              .join('; ')}.`
          : undefined
      }
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
          accessibilityLayer
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_STROKE} />
          <XAxis type="number" tick={AXIS_TICK} tickFormatter={(value) => kgTick(Number(value))} />
          <YAxis
            type="category"
            dataKey="name"
            width={118}
            tick={AXIS_TICK}
            tickFormatter={(value) => truncate(String(value))}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, name) => [formatKg(Number(value)), String(name)]}
          />
          <Legend
            verticalAlign="bottom"
            height={30}
            formatter={(value) => (
              <span className="text-xs text-muted-foreground">{String(value)}</span>
            )}
          />
          <Bar
            dataKey="recyclableWeightKg"
            name="Recyclable"
            stackId="weight"
            fill="var(--chart-1)"
            maxBarSize={22}
          />
          <Bar
            dataKey="nonRecyclableWeightKg"
            name="Non-recyclable"
            stackId="weight"
            fill="var(--chart-3)"
            radius={[0, 6, 6, 0]}
            maxBarSize={22}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
