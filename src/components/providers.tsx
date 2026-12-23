'use client';

import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';
import { RemotePreviewBanner } from '@/components/layout/remote-preview-banner';
import { Toaster } from '@/components/ui/sonner';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <RemotePreviewBanner />
      {children}
      <Toaster />
    </MotionConfig>
  );
}
