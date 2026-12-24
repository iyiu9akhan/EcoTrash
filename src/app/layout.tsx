import type { Metadata, Viewport } from 'next';
import { Montserrat, Quicksand } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { Providers } from '@/components/providers';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import './globals.css';

// Quicksand is the primary display/heading face; Montserrat carries body and
// interface copy. Both expose CSS variables consumed by the Tailwind theme.
const quicksand = Quicksand({
  subsets: ['latin'],
  variable: '--font-quicksand',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'EcoTrash · Waste to worth',
    template: '%s · EcoTrash',
  },
  description:
    'Waste collection, recycling and service-area management for cleaner neighbourhoods in Bangladesh.',
  applicationName: 'EcoTrash',
  keywords: ['waste collection', 'recycling', 'Bangladesh', 'Dhaka', 'EcoTrash'],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1f4d36' },
    { media: '(prefers-color-scheme: dark)', color: '#111a14' },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${quicksand.variable} ${montserrat.variable} h-full`}
    >
      <body className="min-h-dvh">
        {/*
          Runs synchronously before any body content paints, so the stored
          light/dark choice is applied without a flash. Kept as a plain inline
          script (not next/script) because beforeInteractive inline scripts are
          queued by the Next runtime instead of executing immediately.
        */}
        <script
          id="ecotrash-theme-init"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
