import type { ReactNode } from 'react';

interface IllustrationProps {
  className?: string | undefined;
}

function Frame({
  title,
  className,
  children,
}: {
  title: string;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 200 150"
      role="img"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>{title}</title>
      {children}
    </svg>
  );
}

function Ground() {
  return <ellipse cx="100" cy="137" rx="72" ry="9" fill="var(--secondary)" opacity="0.55" />;
}

/** Step 1: the customer submits a pickup request. */
export function RequestSubmittedIllustration({ className }: IllustrationProps) {
  return (
    <Frame title="Pickup request submitted on a phone" className={className}>
      <Ground />
      <rect
        x="28"
        y="20"
        width="92"
        height="116"
        rx="12"
        fill="var(--card)"
        stroke="var(--primary)"
        strokeWidth="2.5"
      />
      <rect x="44" y="36" width="58" height="9" rx="4.5" fill="var(--secondary)" />
      <rect x="44" y="56" width="48" height="6" rx="3" fill="var(--muted)" />
      <rect x="44" y="70" width="56" height="6" rx="3" fill="var(--muted)" />
      <rect x="44" y="84" width="38" height="6" rx="3" fill="var(--muted)" />
      <rect x="44" y="104" width="52" height="18" rx="9" fill="var(--primary)" />
      <path
        d="M57 113l6 6 12-13"
        stroke="var(--primary-foreground)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M122 72c10-2 14-14 16-24"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
      <path
        d="M140 10c-12 0-22 10-22 22 0 16 22 34 22 34s22-18 22-34c0-12-10-22-22-22Z"
        fill="var(--accent)"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="140" cy="33" r="7" fill="var(--primary)" />
    </Frame>
  );
}

/** Step 2: an admin reviews and approves the request. */
export function AdminApprovalIllustration({ className }: IllustrationProps) {
  return (
    <Frame title="Admin approving a request on a clipboard" className={className}>
      <Ground />
      <rect
        x="50"
        y="26"
        width="100"
        height="110"
        rx="14"
        fill="var(--card)"
        stroke="var(--primary)"
        strokeWidth="2.5"
      />
      <rect x="80" y="16" width="40" height="20" rx="10" fill="var(--primary)" />
      <rect
        x="88"
        y="22"
        width="24"
        height="8"
        rx="4"
        fill="var(--primary-foreground)"
        opacity="0.45"
      />
      <rect x="68" y="48" width="64" height="7" rx="3.5" fill="var(--secondary)" />
      <rect x="68" y="63" width="44" height="6" rx="3" fill="var(--muted)" />
      <path
        d="M100 80l24 8v18c0 15-11 25-24 30-13-5-24-15-24-30V88l24-8Z"
        fill="var(--secondary)"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M89 106l8 8 16-18"
        stroke="var(--primary)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="146" cy="118" r="14" fill="var(--accent)" stroke="var(--primary)" strokeWidth="2" />
      <path
        d="M140 118l4 4 8-9"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Frame>
  );
}

/** Step 3: an operator collects the materials. */
export function OperatorPickupIllustration({ className }: IllustrationProps) {
  return (
    <Frame title="Operator collecting materials with a truck" className={className}>
      <Ground />
      <path
        d="M20 34c22-16 38 10 60 2s36-16 56-2"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
      <path
        d="M140 8c-9 0-16 7-16 16 0 12 16 26 16 26s16-14 16-26c0-9-7-16-16-16Z"
        fill="var(--accent)"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="140" cy="24" r="5" fill="var(--primary)" />
      <rect
        x="20"
        y="62"
        width="94"
        height="46"
        rx="8"
        fill="var(--secondary)"
        stroke="var(--primary)"
        strokeWidth="2.5"
      />
      <path
        d="M114 74h24l20 20v14h-44V74Z"
        fill="var(--accent)"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M122 80h14l11 11h-25V80Z"
        fill="var(--card)"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect
        x="32"
        y="44"
        width="24"
        height="18"
        rx="3"
        fill="var(--card)"
        stroke="var(--primary)"
        strokeWidth="2"
      />
      <rect
        x="60"
        y="50"
        width="18"
        height="12"
        rx="3"
        fill="var(--accent)"
        stroke="var(--primary)"
        strokeWidth="2"
      />
      <path d="M20 108h138" stroke="var(--border)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="56" cy="110" r="11" fill="var(--card)" stroke="var(--primary)" strokeWidth="2.5" />
      <circle cx="56" cy="110" r="4" fill="var(--primary)" />
      <circle cx="136" cy="110" r="11" fill="var(--card)" stroke="var(--primary)" strokeWidth="2.5" />
      <circle cx="136" cy="110" r="4" fill="var(--primary)" />
    </Frame>
  );
}

/** Step 4: the customer settles the weighed value in BDT. */
export function CustomerPaymentIllustration({ className }: IllustrationProps) {
  return (
    <Frame title="Customer paying in Bangladeshi Taka" className={className}>
      <Ground />
      <rect
        x="66"
        y="14"
        width="68"
        height="122"
        rx="16"
        fill="var(--card)"
        stroke="var(--primary)"
        strokeWidth="2.5"
      />
      <rect
        x="74"
        y="28"
        width="52"
        height="94"
        rx="8"
        fill="var(--background)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      <rect x="90" y="18" width="20" height="5" rx="2.5" fill="var(--muted)" />
      <rect
        x="38"
        y="66"
        width="96"
        height="54"
        rx="12"
        fill="var(--secondary)"
        stroke="var(--primary)"
        strokeWidth="2.5"
      />
      <path d="M38 82h96" stroke="var(--primary)" strokeWidth="2" />
      <rect
        x="104"
        y="84"
        width="46"
        height="26"
        rx="6"
        fill="var(--accent)"
        stroke="var(--primary)"
        strokeWidth="2"
      />
      <text
        x="127"
        y="103"
        textAnchor="middle"
        fontSize="18"
        fontWeight="700"
        fill="var(--primary)"
      >
        ৳
      </text>
      <circle cx="58" cy="104" r="10" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
      <circle cx="78" cy="110" r="7" fill="var(--accent)" stroke="var(--primary)" strokeWidth="2" />
      <circle cx="154" cy="42" r="16" fill="var(--primary)" />
      <path
        d="M147 42l5 5 10-11"
        stroke="var(--primary-foreground)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Frame>
  );
}

/** Step 5: materials are sorted and sent on for recycling. */
export function SortingRecyclingIllustration({ className }: IllustrationProps) {
  return (
    <Frame title="Materials sorted and sent for recycling" className={className}>
      <Ground />
      <path
        d="M130 44a30 30 0 1 1-10-23"
        stroke="var(--primary)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M112 16l9 5-7 8"
        stroke="var(--primary)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="16" y="106" width="168" height="13" rx="6.5" fill="var(--muted)" />
      <circle cx="38" cy="112" r="5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
      <circle cx="70" cy="112" r="5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
      <circle cx="102" cy="112" r="5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
      <circle cx="134" cy="112" r="5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
      <circle cx="166" cy="112" r="5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
      <rect
        x="26"
        y="64"
        width="42"
        height="42"
        rx="8"
        fill="var(--secondary)"
        stroke="var(--primary)"
        strokeWidth="2.5"
      />
      <rect x="22" y="56" width="50" height="11" rx="5.5" fill="var(--primary)" />
      <rect
        x="79"
        y="64"
        width="42"
        height="42"
        rx="8"
        fill="var(--accent)"
        stroke="var(--primary)"
        strokeWidth="2.5"
      />
      <rect x="75" y="56" width="50" height="11" rx="5.5" fill="var(--primary)" />
      <rect
        x="132"
        y="64"
        width="42"
        height="42"
        rx="8"
        fill="var(--card)"
        stroke="var(--primary)"
        strokeWidth="2.5"
      />
      <rect x="128" y="56" width="50" height="11" rx="5.5" fill="var(--primary)" />
      <path
        d="M47 76l7 12 7-12"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="94" y="76" width="12" height="18" rx="3" fill="var(--primary)" opacity="0.7" />
      <circle cx="153" cy="85" r="8" stroke="var(--primary)" strokeWidth="2.5" />
      <path d="M153 77v8l6 4" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />
    </Frame>
  );
}
