import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';

export interface LegalSection {
  title: string;
  content: ReactNode;
}

interface LegalPageProps {
  title: string;
  summary: string;
  lastUpdated: string;
  sections: readonly LegalSection[];
}

export function LegalPage({ title, summary, lastUpdated, sections }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl pb-6">
      <header>
        <Badge variant="secondary">Legal</Badge>
        <h1 className="mt-4 text-h1 text-balance">{title}</h1>
        <p className="mt-3 text-muted-foreground">{summary}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          Last updated {lastUpdated} · Asia/Dhaka (UTC+06:00)
        </p>
      </header>

      <div className="mt-8 grid gap-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-h3">{section.title}</h2>
            <div className="mt-2 grid gap-2 text-sm leading-relaxed text-muted-foreground">
              {section.content}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
