'use client'
// Barre fixe qui apparaît quand l'en-tête du profil sort de l'écran : avatar, nom et bouton Suivre (essai ?v2=1).
import { useEffect, useState } from 'react'
import FollowButton from '@/components/FollowButton'

export default function ProfileMiniBar({ userId, name, avatar, accent, canFollow }: { userId: string; name: string; avatar?: string | null; accent: string; canFollow: boolean }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const el = document.querySelector('.da-profile')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div className={'pv2-minibar' + (show ? ' on' : '')} aria-hidden={!show}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'U')}&background=003DA6&color=fff&size=64`} alt="" width={30} height={30} />
      <b>{name}</b>
      {canFollow && <span className="pv2-mb-follow"><FollowButton targetUserId={userId} accent={accent} /></span>}
    </div>
  )
}
