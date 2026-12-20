import type { Metadata } from 'next';
import { HomeView } from '@/components/home/home-view';

export const metadata: Metadata = {
  title: 'Waste to worth',
  description:
    'EcoTrash connects households, collection operators and recycling centers across Dhaka, Bangladesh. Live waste categories, BDT rates and service areas.',
};

export default function HomePage() {
  return <HomeView />;
}
