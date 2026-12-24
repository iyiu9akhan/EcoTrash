import type { Metadata } from 'next';
import { CategoriesView } from '@/components/catalog/categories-view';

export const metadata: Metadata = {
  title: 'Waste Categories',
  description:
    'Live EcoTrash waste categories with accepted examples and price per kilogram in Bangladeshi Taka (BDT).',
};

export default function WasteCategoriesPage() {
  return <CategoriesView />;
}
