import './portal.css';
import './portal-docs.css';
import './portal-ops.css';

export const metadata = {
  title: { default: 'Portal — Meraphi', template: '%s — Portal Meraphi' },
  robots: { index: false, follow: false, nocache: true },
  icons: { icon: '/favicon.svg' },
};

// Root layout for the private portal (separate from the public site's root layouts).
export default function PortalRoot({ children }) {
  return <html lang="id"><body suppressHydrationWarning>{children}</body></html>;
}
