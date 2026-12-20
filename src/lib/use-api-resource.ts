'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface ResourceState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
}

export interface ApiResource<T> extends ResourceState<T> {
  reload: () => void;
  setData: (data: T) => void;
}

/**
 * Small client data hook for authenticated screens: abortable loads, a manual
 * retry and a way to replace data after a mutation. `key` identifies the
 * request so changing filters or route ids reloads automatically.
 */
export function useApiResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  key: string,
): ApiResource<T> {
  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    error: null,
    isLoading: true,
  });
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(load);

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setState((previous) => ({ ...previous, error: null, isLoading: true }));

    loadRef.current(controller.signal)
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
          error: cause instanceof Error ? cause.message : 'Something went wrong',
          isLoading: false,
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const setData = useCallback(
    (data: T) => setState({ data, error: null, isLoading: false }),
    [],
  );

  return { ...state, reload, setData };
}
