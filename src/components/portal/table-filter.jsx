'use client';
import { useState } from 'react';

/** Client-side text filter for a portal table (rows are hidden, not removed). */
export function TableFilter({ target, label = 'Cari', placeholder = 'Ketik untuk menyaring…' }) {
  const [shown, setShown] = useState(null);
  function filter(value) {
    const table = document.getElementById(target);
    if (!table) return;
    const needle = value.trim().toLowerCase();
    let n = 0;
    for (const row of table.tBodies[0]?.rows ?? []) {
      const hit = !needle || row.textContent.toLowerCase().includes(needle);
      row.hidden = !hit;
      if (hit) n++;
    }
    setShown(needle ? n : null);
  }
  return (
    <div className="table-filter">
      <label htmlFor={`${target}-filter`}>{label}</label>
      <input id={`${target}-filter`} type="search" placeholder={placeholder} onChange={e => filter(e.target.value)} autoComplete="off" />
      {shown !== null && <span role="status">{shown} baris cocok</span>}
    </div>
  );
}
