/** Isotipo: un corazón abierto que también es un visto bueno; el punto es el niño que lo completa. */
export function Isotipo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--color-navy)" />
      <path d="M15 23.9 8.6 17.5a4.9 4.9 0 0 1 6.9-6.9l.5.5M15 23.9l8.6-8.6" fill="none" stroke="var(--color-on-navy)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="21.3" cy="9.9" r="2.6" fill="var(--color-teal)" />
    </svg>
  );
}

export function Marca() {
  return <span className="marca"><Isotipo />SoftPediaCare</span>;
}
