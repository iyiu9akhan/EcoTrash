'use client';

import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';
import { RemotePreviewBanner } from '@/components/layout/remote-preview-banner';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { Toaster } from '@/components/ui/sonner';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <RemotePreviewBanner />
        {children}
        <Toaster />
      </MotionConfig>
    </ThemeProvider>
  );
}
