import { API_ROUTES, apiFetch } from './api-client';
import type { RequestStatus } from './requests';

/**
 * Role-scoped analytics from the EcoTrash API. The server derives the scope
 * from the authenticated profile: customers only see their own requests,
 * operators only their assigned ones, admins the whole platform.
 */
export type AnalyticsScope = 'CUSTOMER' | 'OPERATOR' | 'ADMIN';

export interface AnalyticsRange {
  from: string | null;
  to: string | null;
}

export interface AnalyticsSummary {
  totalRequests: number;
  activeRequests: number;
  completedRequests: number;
  awaitingPayment: number;
  collectedWeightKg: number;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  unclassifiedWeightKg: number;
  revenue: number;
  paymentCount: number;
}

export interface AnalyticsCategoryRow {
  categoryId: string | null;
  categoryName: string;
  weightKg: number;
  requestCount: number;
}

export interface AnalyticsRecyclingSplit {
  collectedWeightKg: number;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  unclassifiedWeightKg: number;
}

export interface AnalyticsMonthlyCollectionRow {
  month: string;
  weightKg: number;
  requestCount: number;
}

export interface AnalyticsMonthlyRevenueRow {
  month: string;
  revenue: number;
  paymentCount: number;
}

export interface AnalyticsMonthlyRequestRow {
  month: string;
  requestCount: number;
}

export interface AnalyticsAreaRow {
  serviceAreaId: string | null;
  name: string;
  code: string;
  weightKg: number;
  requestCount: number;
}

export interface AnalyticsCenterRow {
  centerId: string | null;
  name: string;
  code: string | null;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  processedItems: number;
  requestCount: number;
}

export interface AnalyticsStatusRow {
  status: RequestStatus;
  count: number;
}

export interface Analytics {
  scope: AnalyticsScope;
  generatedAt: string;
  range: AnalyticsRange;
  summary: AnalyticsSummary;
  wasteByCategory: AnalyticsCategoryRow[];
  recyclingSplit: AnalyticsRecyclingSplit;
  monthlyCollections: AnalyticsMonthlyCollectionRow[];
  monthlyRequests: AnalyticsMonthlyRequestRow[];
  monthlyRevenue: AnalyticsMonthlyRevenueRow[];
  areaCollections: AnalyticsAreaRow[];
  centerPerformance: AnalyticsCenterRow[];
  statusDistribution: AnalyticsStatusRow[];
}

export interface AnalyticsParams {
  /** Asia/Dhaka calendar day, `YYYY-MM-DD`. */
  from?: string;
  /** Asia/Dhaka calendar day, `YYYY-MM-DD`. */
  to?: string;
}

function analyticsPath(params: AnalyticsParams): string {
  const search = new URLSearchParams();
  if (params.from) {
    search.set('from', params.from);
  }
  if (params.to) {
    search.set('to', params.to);
  }
  const query = search.toString();
  return query ? `${API_ROUTES.analytics}?${query}` : API_ROUTES.analytics;
}

export function getAnalytics(
  params: AnalyticsParams = {},
  signal?: AbortSignal,
): Promise<{ analytics: Analytics }> {
  return apiFetch(analyticsPath(params), signal ? { signal } : {});
}
