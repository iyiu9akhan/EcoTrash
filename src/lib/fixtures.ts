/**
 * Bangladesh-oriented examples for future screens, Storybook-style previews and
 * documentation. These are static fixtures only; no backend calls are made.
 */
export interface ServiceAreaFixture {
  id: string;
  name: string;
  code: string;
  division: string;
  district: string;
  isActive: boolean;
}

export const SERVICE_AREA_FIXTURES: readonly ServiceAreaFixture[] = [
  {
    id: 'area-tejgaon',
    name: 'Tejgaon',
    code: 'DHA-TEJ',
    division: 'Dhaka',
    district: 'Dhaka',
    isActive: true,
  },
  {
    id: 'area-mohammadpur',
    name: 'Mohammadpur',
    code: 'DHA-MOH',
    division: 'Dhaka',
    district: 'Dhaka',
    isActive: true,
  },
  {
    id: 'area-dhanmondi',
    name: 'Dhanmondi',
    code: 'DHA-DHA',
    division: 'Dhaka',
    district: 'Dhaka',
    isActive: true,
  },
  {
    id: 'area-uttara',
    name: 'Uttara',
    code: 'DHA-UTT',
    division: 'Dhaka',
    district: 'Dhaka',
    isActive: true,
  },
  {
    id: 'area-chattogram',
    name: 'Chattogram City',
    code: 'CTG-CITY',
    division: 'Chattogram',
    district: 'Chattogram',
    isActive: false,
  },
] as const;

export const ADDRESS_PLACEHOLDERS = {
  pickup: 'House 12, Road 5, Dhanmondi, Dhaka 1205',
  office: 'Level 4, Gulshan Avenue, Dhaka 1212',
  center: 'Waste Transfer Station, Tejgaon Industrial Area, Dhaka',
} as const;

export const SAMPLE_AMOUNTS_BDT = {
  collectionFee: 250,
  pickupFee: 1250,
  monthlyRevenue: 125_000,
} as const;
