import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/legal-page';
import { formatDhakaDate } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms for using the EcoTrash web app and collection services.',
};

const LAST_UPDATED = '2026-12-20';

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      summary="These terms apply to the EcoTrash web app and the collection services requested through it during the Dhaka pilot."
      lastUpdated={formatDhakaDate(LAST_UPDATED)}
      sections={[
        {
          title: 'Using EcoTrash',
          content: (
            <p>
              Use the platform only for lawful waste collection and recycling requests. Do not
              submit hazardous materials that are not accepted, impersonate another person, or
              attempt to bypass role checks. Access is granted by role, and the server always
              re-checks the role stored in MongoDB.
            </p>
          ),
        },
        {
          title: 'Accounts',
          content: (
            <p>
              You are responsible for the accuracy of your account and contact details. Public
              sign-up creates a CUSTOMER account; operator and admin accounts are managed by
              EcoTrash. Sign out on shared devices.
            </p>
          ),
        },
        {
          title: 'Pickups, pricing and payment',
          content: (
            <p>
              Prices are shown in Bangladeshi Taka (BDT, ৳) per kilogram and are based on the
              weight recorded at pickup. Dates and times are handled in Asia/Dhaka (UTC+06:00).
              Online payment may not be available during the pilot; your dashboard shows the
              payment status recorded by EcoTrash.
            </p>
          ),
        },
        {
          title: 'Accepted materials',
          content: (
            <p>
              The live category list describes what is normally accepted. The collection team
              may reject contaminated, unsafe or unlisted items. Final weight and quality are
              confirmed on site.
            </p>
          ),
        },
        {
          title: 'Recycling centers',
          content: (
            <p>
              Recycling centers shown in the app are directory records. A listing does not by
              itself create a commercial partnership, endorsement or integration with a center.
            </p>
          ),
        },
        {
          title: 'Availability and changes',
          content: (
            <p>
              The service is a pilot and may change, pause or be unavailable in some areas. We
              may update these terms; the last-updated date above reflects the current version.
            </p>
          ),
        },
        {
          title: 'Contact',
          content: (
            <p>
              Questions about these terms: <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/about">the EcoTrash team</Link>{' '}
              or{' '}
              <a className="font-medium text-primary underline-offset-4 hover:underline" href="mailto:legal@ecotrash.example">
                legal@ecotrash.example
              </a>
              .
            </p>
          ),
        },
      ]}
    />
  );
}
