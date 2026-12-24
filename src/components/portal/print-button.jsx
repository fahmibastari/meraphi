'use client';

export function PrintButton({ children = 'Cetak / simpan PDF' }) {
  return <button type="button" className="btn btn-primary" onClick={() => window.print()}>{children}</button>;
}
