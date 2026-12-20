import type { Metadata } from 'next';
import { ServicesView } from '@/components/services/services-view';

export const metadata: Metadata = {
  title: 'Services',
  description:
    'EcoTrash collection services are derived from the active waste categories in the platform catalogue, with BDT rates per kilogram.',
};

export default function ServicesPage() {
  return <ServicesView />;
}
