import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/legal-page';
import { formatDhakaDate } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How EcoTrash handles account, profile and collection data.',
};

const LAST_UPDATED = '2026-12-20';

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      summary="This policy covers the EcoTrash web app and API during the Dhaka pilot. It describes the data the platform actually handles."
      lastUpdated={formatDhakaDate(LAST_UPDATED)}
      sections={[
        {
          title: 'Information we collect',
          content: (
            <>
              <p>
                Account data from Better Auth (name, email, session records), profile data such
                as phone number, role and service-area assignment, and the collection requests,
                payments and notifications you create in the platform.
              </p>
              <p>
                Uploaded images are stored with Cloudinary after a server-signed upload. The
                EcoTrash API never receives your Cloudinary secret.
              </p>
            </>
          ),
        },
        {
          title: 'How we use it',
          content: (
            <p>
              To sign you in, route collection requests to the right area and operator, record
              weights and payment status, show your dashboard, and keep the platform secure and
              auditable.
            </p>
          ),
        },
        {
          title: 'Sharing',
          content: (
            <p>
              Data is shared only with the infrastructure needed to run the service (MongoDB
              Atlas for storage, Better Auth for identity, Cloudinary for images) and with
              EcoTrash staff or operators who need it to fulfil your request. We do not sell
              personal data.
            </p>
          ),
        },
        {
          title: 'Cookies and sessions',
          content: (
            <p>
              Better Auth uses a session cookie shared across the local development ports. The
              short-lived access token is kept in memory and cleared on logout - it is not
              written to local storage.
            </p>
          ),
        },
        {
          title: 'Retention and your choices',
          content: (
            <p>
              You can update contact details from your profile. Deactivation requests and data
              questions can be sent to{' '}
              <a className="font-medium text-primary underline-offset-4 hover:underline" href="mailto:privacy@ecotrash.example">
                privacy@ecotrash.example
              </a>
              . Some records may be kept where required for financial or operational history.
            </p>
          ),
        },
        {
          title: 'Contact',
          content: (
            <p>
              Questions about this policy: <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/about">the EcoTrash team</Link>{' '}
              or{' '}
              <a className="font-medium text-primary underline-offset-4 hover:underline" href="mailto:privacy@ecotrash.example">
                privacy@ecotrash.example
              </a>
              .
            </p>
          ),
        },
      ]}
    />
  );
}
