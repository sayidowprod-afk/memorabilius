'use client'
/* eslint-disable @next/next/no-img-element */
// Carte « Collectionneur » des packs : un membre du site, en médaillon. Elle prend toute la place du cadre qui la contient
// (toutes les tailles sont proportionnelles à la largeur de la carte).
import { useState } from 'react'
import type { MemberInfo } from '@/lib/packs'
import { usePacksT, rarityKey } from '@/lib/packsI18n'
import { useLang, localeFor } from '@/lib/LangContext'
import { getTeamById } from '@/lib/sportsTeams'
import './collector.css'

export default function MemberCard({ name, img, info }: { name: string; img: string; info: MemberInfo }) {
  const T = usePacksT()
  const { lang } = useLang()
  const [broken, setBroken] = useState(false)
  const team = info.team ? getTeamById(info.team) : null
  const n = (v: number) => (v || 0).toLocaleString(localeFor(lang))
  // un long pseudo rétrécit pour tenir sur le ruban
  const size = name.length > 13 ? Math.max(5, (9.3 * 13) / name.length) : 9.3
  return (
    <span className="mc" style={{ ['--t' as string]: team?.color || '#003DA6' }}>
      <span className="mc-in">
        <span className="mc-rays" />
        <span className="mc-top"><img src="/memorabilius-logo-white-sm.png" alt="Memorabilius" /><em>{T(rarityKey(4))}</em></span>
        <span className="mc-title">{T('collector')}</span>
        <span className="mc-med">
          {img && !broken
            ? <img src={img} alt="" onError={() => setBroken(true)} />
            : <b>{name.slice(0, 2).toUpperCase()}</b>}
        </span>
        <span className="mc-ribbon" style={{ fontSize: `${size}cqw` }}>{name}</span>
        <span className="mc-bottom">
          <span className="mc-stats">
            {([[info.cards, T('mCards')], [info.rc, 'RC'], [info.auto, 'Auto'], [info.num, 'Num']] as const).map(([v, label]) => (
              <span key={label}><b>{n(v)}</b><i>{label}</i></span>
            ))}
          </span>
          {team && <span className="mc-foot">{team.name}</span>}
          {info.since ? <span className="mc-foot">{T('mSince', { y: info.since })}</span> : null}
        </span>
        <span className="mc-shine" />
      </span>
    </span>
  )
}
