'use client';

import { useEffect, useState } from 'react';
import {
  getActiveCategories,
  getActiveRecyclingCenters,
  getActiveServiceAreas,
  type ApiRecyclingCenter,
  type ApiServiceArea,
  type ApiWasteCategory,
} from './catalog';

export interface CatalogResource<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  reload: () => void;
}

interface ResourceState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
}

function useCatalogResource<T>(load: (signal: AbortSignal) => Promise<T>): CatalogResource<T> {
  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    error: null,
    isLoading: true,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    load(controller.signal)
      .then((data) => {
        if (active) {
          setState({ data, error: null, isLoading: false });
        }
      })
      .catch((cause: unknown) => {
        if (!active || controller.signal.aborted) {
          return;
        }
        setState({
          data: null,
          error: cause instanceof Error ? cause.message : 'Could not load EcoTrash data',
          isLoading: false,
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [load, attempt]);

  function reload(): void {
    setState((previous) => ({ ...previous, error: null, isLoading: true }));
    setAttempt((value) => value + 1);
  }

  return { ...state, reload };
}

function loadCategories(signal: AbortSignal): Promise<ApiWasteCategory[]> {
  return getActiveCategories(signal);
}

function loadServiceAreas(signal: AbortSignal): Promise<ApiServiceArea[]> {
  return getActiveServiceAreas(signal);
}

function loadRecyclingCenters(signal: AbortSignal): Promise<ApiRecyclingCenter[]> {
  return getActiveRecyclingCenters(signal);
}

export function useActiveCategories(): CatalogResource<ApiWasteCategory[]> {
  return useCatalogResource(loadCategories);
}

export function useActiveServiceAreas(): CatalogResource<ApiServiceArea[]> {
  return useCatalogResource(loadServiceAreas);
}

export function useActiveRecyclingCenters(): CatalogResource<ApiRecyclingCenter[]> {
  return useCatalogResource(loadRecyclingCenters);
}
