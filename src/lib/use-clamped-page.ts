'use client';

import { useEffect } from 'react';

/**
 * Keeps a 1-based page cursor inside the range the API reports. When the last
 * row of the last page is deleted (or a filter shrinks the result set), the
 * list snaps back to the last real page instead of rendering "Page 9 of 5"
 * over an empty list.
 */
export function useClampedPage(
  page: number,
  pages: number | undefined,
  setPage: (page: number) => void,
): void {
  useEffect(() => {
    if (pages !== undefined && pages >= 1 && page > pages) {
      setPage(pages);
    }
  }, [page, pages, setPage]);
}
