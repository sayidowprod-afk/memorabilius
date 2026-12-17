'use client'
// Volet repliable « Vente / Trade » : replié par défaut, avec un résumé d'une ligne ; s'ouvre tout seul si la carte est déjà en vente.
import { useState, type ReactNode } from 'react'

export default function SaleDrawer({ title, subtitle, badge, active, children }: { title: string; subtitle: string; badge: string; active: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(active)
  return (
    <div className={`sd${open ? ' open' : ''}`}>
      <button type="button" className="sd-head" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span className="sd-ico" aria-hidden>🏷️</span>
        <span className="sd-txt"><b>{title}</b><small>{subtitle}</small></span>
        {active && <span className="sd-badge">{badge}</span>}
        <span className="sd-chev" aria-hidden>{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="sd-body">{children}</div>}
    </div>
  )
}
