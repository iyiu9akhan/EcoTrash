import {
  AdminApprovalIllustration,
  CustomerPaymentIllustration,
  OperatorPickupIllustration,
  RequestSubmittedIllustration,
  SortingRecyclingIllustration,
} from '@/components/illustrations/how-it-works';
import { SectionHeading } from '@/components/section-heading';

const STEPS = [
  {
    title: 'Request submitted',
    description:
      'Choose your service area, list your materials and pick a preferred time. The request enters the EcoTrash queue.',
    Illustration: RequestSubmittedIllustration,
  },
  {
    title: 'Admin approval',
    description:
      'An EcoTrash admin reviews the request against active coverage and rates, then approves or rejects it.',
    Illustration: AdminApprovalIllustration,
  },
  {
    title: 'Operator pickup',
    description:
      'An assigned operator collects the materials from your address and records the actual weight.',
    Illustration: OperatorPickupIllustration,
  },
  {
    title: 'Customer payment',
    description:
      'The weighed value is priced in BDT (৳) and the payment is settled through the platform.',
    Illustration: CustomerPaymentIllustration,
  },
  {
    title: 'Sorting & recycling',
    description:
      'The operator sorts the load and sends recyclables to the Dhaka recycling centers listed in the platform.',
    Illustration: SortingRecyclingIllustration,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section className="mt-14" aria-labelledby="how-it-works-heading">
      <SectionHeading
        id="how-it-works-heading"
        eyebrow="How it works"
        title="Five steps from doorstep to recycling"
        description="The same lifecycle the dashboard and operator tools are built around."
      />
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {STEPS.map((step, index) => {
          const Illustration = step.Illustration;

          return (
            <li key={step.title} className="min-w-0">
              <div className="flex h-full flex-col rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-eyebrow font-semibold uppercase text-primary">
                    Step {index + 1}
                  </span>
                  <span
                    aria-hidden="true"
                    className="grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <Illustration className="mt-3 h-auto w-full" />
                <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
