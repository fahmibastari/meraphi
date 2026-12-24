'use client';
import { usePathname } from 'next/navigation';

export function NavLinks({ items }) {
  const path = usePathname() || '';
  const active = href => (href === '/internal/' ? path === '/internal' || path === '/internal/' : path.startsWith(href.replace(/\/$/, '')));
  return (
    <ul>
      {items.map(([label, href]) => (
        <li key={href}><a href={href} aria-current={active(href) ? 'page' : undefined}>{label}</a></li>
      ))}
    </ul>
  );
}
