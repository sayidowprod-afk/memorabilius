'use client'
import { toast } from '@/lib/toast'
import { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { shrinkEventImage } from '@/lib/eventImage'
import { useTheme } from '@/lib/ThemeContext'
import { useLang, localeFor } from '@/lib/LangContext'

type Request = {
  id: number
  title: string
  description: string | null
  date: string
  time: string | null
  end_date: string | null
  city: string
  country: string
  location_name: string | null
  website: string | null
  user_id: string
  status: string
  created_at: string
  profile?: { display_name: string; avatar_url: string | null }
}

type Event = {
  id: number
  title: string
  description: string | null
  date: string
  time?: string | null
  end_date?: string | null
  city: string
  country: string
  location_name: string | null
  website: string | null
  image_url?: string | null
}

export default function AdminEvenements() {
  const { dark } = useTheme()
  const { t, lang } = useLang()
  const router = useRouter()
  const [requests, setRequests] = useState<Request[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddManual, setShowAddManual] = useState(false)
  const [manualForm, setManualForm] = useState({ title: '', description: '', date: '', time: '', end_date: '', city: '', country: 'France', location_name: '', website: '', image_url: '' })
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingImg, setUploadingImg] = useState(false)
  const imgInputRef = useRef<HTMLInputElement>(null)
  const editImgInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/connexion'); return }
      const { data: p } = await supabase.from('profiles').select('is_admin').eq('id', session.user.id).single()
      if (!p?.is_admin) { router.replace('/'); return }
      loadAll()
    })
  }, [])

  const loadAll = async () => {
    setLoading(true)
    const { data: reqs } = await supabase.from('event_requests').select('*').order('created_at', { ascending: false })
    if (reqs && reqs.length > 0) {
      const ids = [...new Set(reqs.map((r: any) => r.user_id))]
      const { data: profs } = await supabase.from('profiles').select('id, display_name, avatar_url').in('id', ids)
      const profMap = Object.fromEntries((profs || []).map((p: any) => [p.id, p]))
      setRequests(reqs.map((r: any) => ({ ...r, profile: profMap[r.user_id] })))
    } else {
      setRequests([])
    }
    const { data: evs } = await supabase.from('events').select('*').order('date', { ascending: true })
    setEvents(evs || [])
    setLoading(false)
  }

  // Ajout, modification et suppression passent par l'API admin (clé de service) : la sécurité de la base refusait la suppression des participants et un champ vide faisait échouer l'ajout, le tout sans message.
  const callEvents = async (body: Record<string, unknown>): Promise<boolean> => {
    const { data: { session } } = await supabase.auth.getSession()
    const r = await fetch('/api/admin/events', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (session?.access_token || '') }, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok || j.error) { toast.error('Erreur : ' + (j.error || r.status)); return false }
    return true
  }

  const approve = async (req: Request) => {
    await supabase.from('events').insert({
      title: req.title, description: req.description, date: req.date, time: req.time, end_date: req.end_date,
      city: req.city, country: req.country, location_name: req.location_name, website: req.website
    })
    await supabase.from('event_requests').update({ status: 'approved' }).eq('id', req.id)
    loadAll()
  }

  const reject = async (req: Request) => {
    await supabase.from('event_requests').update({ status: 'rejected' }).eq('id', req.id)
    loadAll()
  }

  const deleteEvent = async (id: number) => {
    if (!confirm(t('evadmin_confirm_delete_event'))) return
    if (!(await callEvents({ action: 'delete', id }))) return
    loadAll()
  }

  const uploadEventImage = async (file: File): Promise<string | null> => {
    setUploadingImg(true)
    const img = await shrinkEventImage(file)
    const path = `evenements/${Date.now()}_${img.name.replace(/[^a-z0-9.]/gi, '_')}`
    const { error } = await supabase.storage.from('avatars').upload(path, img, { upsert: true, cacheControl: '31536000' })
    setUploadingImg(false)
    if (error) { toast.error(t('evadmin_err_upload_image') + error.message); return null }
    return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
  }

  const saveEdit = async () => {
    if (!editingEvent) return
    setSaving(true)
    const ok = await callEvents({ action: 'update', id: editingEvent.id, event: {
      title: editingEvent.title, description: editingEvent.description, date: editingEvent.date,
      time: editingEvent.time, end_date: editingEvent.end_date,
      city: editingEvent.city, country: editingEvent.country, location_name: editingEvent.location_name,
      website: editingEvent.website, image_url: editingEvent.image_url
    } })
    if (!ok) { setSaving(false); return }
    setSaving(false)
    setEditingEvent(null)
    loadAll()
  }

  const addManual = async () => {
    if (!manualForm.title || !manualForm.date || !manualForm.city) return
    setSaving(true)
    const ok = await callEvents({ action: 'create', event: manualForm })
    setSaving(false)
    if (!ok) return
    setShowAddManual(false)
    setManualForm({ title: '', description: '', date: '', time: '', end_date: '', city: '', country: 'France', location_name: '', website: '', image_url: '' })
    loadAll()
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'short', year: 'numeric' })

  const bg = dark ? '#121212' : '#f7f8fa'
  const card = dark ? '#1e1e1e' : 'white'
  const border = dark ? '#2a2a2a' : '#eee'
  const text = dark ? '#e0e0e0' : '#222'
  const sub = dark ? '#999' : '#666'
  const inp: React.CSSProperties = {
    width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${border}`,
    background: dark ? '#2a2a2a' : '#fafafa', color: text, fontSize: 14, boxSizing: 'border-box'
  }

  const pending = requests.filter(r => r.status === 'pending')
  const processed = requests.filter(r => r.status !== 'pending')

  return (
    <div style={{ minHeight: '100vh', background: bg, padding: '32px 16px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ color: text, margin: 0, fontSize: 26, fontWeight: 800 }}>{t('evadmin_title')}</h1>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => setShowAddManual(true)} style={{ padding: '10px 18px', borderRadius: 8, background: '#27ae60', color: 'white', fontWeight: 700, fontSize: 14, border: 'none', cursor: 'pointer' }}>{t('evadmin_add_manually')}</button>
            <a href="/evenements" style={{ padding: '10px 18px', borderRadius: 8, background: dark ? '#2a2a2a' : '#eee', color: text, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>{t('evadmin_back')}</a>
          </div>
        </div>

        {loading ? <p style={{ color: sub }}>{t('evadmin_loading')}</p> : (
          <>
            {/* Demandes en attente */}
            <h2 style={{ color: text, fontSize: 17, fontWeight: 800, marginBottom: 14 }}>
              {t('evadmin_pending_requests')} {pending.length > 0 && <span style={{ background: '#e74c3c', color: 'white', borderRadius: 10, padding: '2px 8px', fontSize: 12, marginLeft: 8 }}>{pending.length}</span>}
            </h2>
            {pending.length === 0 ? (
              <p style={{ color: sub, fontSize: 14, marginBottom: 32 }}>{t('evadmin_no_pending')}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 40 }}>
                {pending.map(req => (
                  <div key={req.id} style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: '18px 20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                      <div style={{ flex: 1 }}>
                        <p style={{ color: text, margin: '0 0 4px', fontWeight: 800, fontSize: 16 }}>{req.title}</p>
                        <p style={{ color: '#003DA6', margin: '0 0 2px', fontSize: 13, fontWeight: 600 }}>📅 {formatDate(req.date)} — 📍 {req.city}{req.country !== 'France' ? `, ${req.country}` : ''}</p>
                        {req.location_name && <p style={{ color: sub, margin: '0 0 2px', fontSize: 13 }}>{req.location_name}</p>}
                        {req.description && <p style={{ color: sub, margin: '6px 0 0', fontSize: 13 }}>{req.description}</p>}
                        {req.website && <p style={{ color: sub, margin: '4px 0 0', fontSize: 12 }}>🔗 {req.website}</p>}
                        <p style={{ color: sub, margin: '8px 0 0', fontSize: 12 }}>
                          {t('evadmin_by_prefix')} <strong style={{ color: text }}>{req.profile?.display_name || req.user_id}</strong> · {formatDate(req.created_at)}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                        <button onClick={() => approve(req)} style={{ padding: '8px 16px', borderRadius: 8, background: '#27ae60', color: 'white', fontWeight: 700, border: 'none', cursor: 'pointer', fontSize: 13 }}>{t('evadmin_approve')}</button>
                        <button onClick={() => reject(req)} style={{ padding: '8px 16px', borderRadius: 8, background: '#e74c3c', color: 'white', fontWeight: 700, border: 'none', cursor: 'pointer', fontSize: 13 }}>{t('evadmin_refuse')}</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Événements publiés */}
            <h2 style={{ color: text, fontSize: 17, fontWeight: 800, marginBottom: 14 }}>{t('evadmin_published_events')} ({events.length})</h2>
            {events.length === 0 ? (
              <p style={{ color: sub, fontSize: 14, marginBottom: 32 }}>{t('evadmin_no_published')}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 40 }}>
                {events.map(ev => (
                  <div key={ev.id} style={{ background: card, border: `1px solid ${border}`, borderRadius: 10, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {(ev as any).image_url && <img src={(ev as any).image_url} alt={ev.title} style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 6 }} />}
                      <div>
                        <p style={{ color: text, margin: 0, fontWeight: 700 }}>{ev.title}</p>
                        <p style={{ color: sub, margin: '2px 0 0', fontSize: 13 }}>{formatDate(ev.date)} · {ev.city}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => setEditingEvent(ev as any)} style={{ padding: '6px 14px', borderRadius: 8, background: 'none', border: `1px solid #003DA6`, color: '#003DA6', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>{t('evadmin_modify')}</button>
                      <button onClick={() => deleteEvent(ev.id)} style={{ padding: '6px 14px', borderRadius: 8, background: 'none', border: `1px solid #e74c3c`, color: '#e74c3c', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>{t('evadmin_delete')}</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Demandes traitées */}
            {processed.length > 0 && (
              <>
                <h2 style={{ color: sub, fontSize: 15, fontWeight: 700, marginBottom: 12 }}>{t('evadmin_processed_requests')}</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, opacity: 0.6 }}>
                  {processed.map(req => (
                    <div key={req.id} style={{ background: card, border: `1px solid ${border}`, borderRadius: 10, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <p style={{ color: text, margin: 0, fontWeight: 600, fontSize: 14 }}>{req.title}</p>
                        <p style={{ color: sub, margin: '2px 0 0', fontSize: 12 }}>{req.city} · {formatDate(req.date)}</p>
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 700, color: req.status === 'approved' ? '#27ae60' : '#e74c3c', background: req.status === 'approved' ? '#eafaf1' : '#fdecea', padding: '3px 10px', borderRadius: 10 }}>
                        {req.status === 'approved' ? t('evadmin_approved') : t('evadmin_refused')}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Modal édition événement */}
      {editingEvent && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={() => setEditingEvent(null)}>
          <div style={{ background: card, borderRadius: 16, padding: 28, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ color: text, margin: '0 0 20px', fontSize: 18, fontWeight: 800 }}>{t('evadmin_edit_event_title')}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input style={inp} placeholder={t('evadmin_ph_name')} value={editingEvent.title} onChange={e => setEditingEvent(ev => ev ? { ...ev, title: e.target.value } : ev)} />
              <textarea style={{ ...inp, minHeight: 70, resize: 'vertical' }} placeholder={t('evadmin_ph_description')} value={editingEvent.description || ''} onChange={e => setEditingEvent(ev => ev ? { ...ev, description: e.target.value } : ev)} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input style={inp} type="date" value={editingEvent.date} onChange={e => setEditingEvent(ev => ev ? { ...ev, date: e.target.value } : ev)} />
                <input style={inp} type="time" value={editingEvent.time || ''} onChange={e => setEditingEvent(ev => ev ? { ...ev, time: e.target.value } : ev)} title={t('events_time')} />
              </div>
              <div>
                <input style={inp} type="date" value={editingEvent.end_date || ''} min={editingEvent.date || undefined} onChange={e => setEditingEvent(ev => ev ? { ...ev, end_date: e.target.value } : ev)} title={t('events_end_date')} />
                <p style={{ fontSize: 11, color: sub, margin: '4px 0 0' }}>{t('events_end_date_hint')}</p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input style={inp} placeholder={t('evadmin_ph_city')} value={editingEvent.city} onChange={e => setEditingEvent(ev => ev ? { ...ev, city: e.target.value } : ev)} />
                <input style={inp} placeholder={t('evadmin_ph_country')} value={editingEvent.country} onChange={e => setEditingEvent(ev => ev ? { ...ev, country: e.target.value } : ev)} />
              </div>
              <input style={inp} placeholder={t('evadmin_ph_location')} value={editingEvent.location_name || ''} onChange={e => setEditingEvent(ev => ev ? { ...ev, location_name: e.target.value } : ev)} />
              <input style={inp} placeholder={t('evadmin_ph_website')} value={(editingEvent as any).website || ''} onChange={e => setEditingEvent(ev => ev ? { ...ev, website: e.target.value } : ev)} />
              <div>
                <input ref={editImgInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={async e => {
                  const file = e.target.files?.[0]; if (!file) return
                  const url = await uploadEventImage(file)
                  if (url) setEditingEvent(ev => ev ? { ...ev, image_url: url } : ev)
                }} />
                {editingEvent.image_url ? (
                  <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', background: dark ? '#0c0c14' : '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', maxHeight: 160 }}>
                    <img src={editingEvent.image_url} alt="" style={{ width: '100%', maxHeight: 160, objectFit: 'contain', display: 'block' }} />
                    <button type="button" onClick={() => setEditingEvent(ev => ev ? { ...ev, image_url: undefined } : ev)} style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', width: 26, height: 26, color: 'white', cursor: 'pointer', fontWeight: 700 }}>✕</button>
                    <button type="button" onClick={() => editImgInputRef.current?.click()} style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: 8, padding: '4px 10px', color: 'white', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>{t('evadmin_change')}</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => editImgInputRef.current?.click()} disabled={uploadingImg} style={{ width: '100%', padding: '10px', borderRadius: 8, border: `2px dashed ${border}`, background: 'none', color: sub, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                    {uploadingImg ? t('evadmin_uploading') : t('evadmin_add_image')}
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button onClick={() => setEditingEvent(null)} style={{ flex: 1, padding: '11px', borderRadius: 8, border: `1px solid ${border}`, background: 'none', color: text, fontWeight: 600, cursor: 'pointer' }}>{t('profile_cancel')}</button>
                <button onClick={saveEdit} disabled={saving} style={{ flex: 2, padding: '11px', borderRadius: 8, background: '#003DA6', color: 'white', fontWeight: 700, border: 'none', cursor: 'pointer' }}>
                  {saving ? t('evadmin_saving') : t('evadmin_save')}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal ajout manuel */}
      {showAddManual && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={() => setShowAddManual(false)}>
          <div style={{ background: card, borderRadius: 16, padding: 28, width: '100%', maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <h2 style={{ color: text, margin: '0 0 20px', fontSize: 18, fontWeight: 800 }}>{t('evadmin_add_event_title')}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input style={inp} placeholder={t('evadmin_ph_name')} value={manualForm.title} onChange={e => setManualForm(f => ({ ...f, title: e.target.value }))} />
              <textarea style={{ ...inp, minHeight: 70, resize: 'vertical' }} placeholder={t('evadmin_ph_description')} value={manualForm.description} onChange={e => setManualForm(f => ({ ...f, description: e.target.value }))} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input style={inp} type="date" value={manualForm.date} onChange={e => setManualForm(f => ({ ...f, date: e.target.value }))} />
                <input style={inp} type="time" value={manualForm.time} onChange={e => setManualForm(f => ({ ...f, time: e.target.value }))} title={t('events_time')} />
              </div>
              <div>
                <input style={inp} type="date" value={manualForm.end_date} min={manualForm.date || undefined} onChange={e => setManualForm(f => ({ ...f, end_date: e.target.value }))} title={t('events_end_date')} />
                <p style={{ fontSize: 11, color: sub, margin: '4px 0 0' }}>{t('events_end_date_hint')}</p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input style={inp} placeholder={t('evadmin_ph_city')} value={manualForm.city} onChange={e => setManualForm(f => ({ ...f, city: e.target.value }))} />
                <input style={inp} placeholder={t('evadmin_ph_country')} value={manualForm.country} onChange={e => setManualForm(f => ({ ...f, country: e.target.value }))} />
              </div>
              <input style={inp} placeholder={t('evadmin_ph_location')} value={manualForm.location_name} onChange={e => setManualForm(f => ({ ...f, location_name: e.target.value }))} />
              <input style={inp} placeholder={t('evadmin_ph_website')} value={manualForm.website} onChange={e => setManualForm(f => ({ ...f, website: e.target.value }))} />
              <div>
                <input ref={imgInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={async e => {
                  const file = e.target.files?.[0]; if (!file) return
                  const url = await uploadEventImage(file)
                  if (url) setManualForm(f => ({ ...f, image_url: url }))
                }} />
                {manualForm.image_url ? (
                  <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', background: dark ? '#0c0c14' : '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', maxHeight: 160 }}>
                    <img src={manualForm.image_url} alt="" style={{ width: '100%', maxHeight: 160, objectFit: 'contain', display: 'block' }} />
                    <button type="button" onClick={() => setManualForm(f => ({ ...f, image_url: '' }))} style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', width: 26, height: 26, color: 'white', cursor: 'pointer', fontWeight: 700 }}>✕</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => imgInputRef.current?.click()} disabled={uploadingImg} style={{ width: '100%', padding: '10px', borderRadius: 8, border: `2px dashed ${border}`, background: 'none', color: sub, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                    {uploadingImg ? t('evadmin_uploading') : t('evadmin_add_image_optional')}
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button onClick={() => setShowAddManual(false)} style={{ flex: 1, padding: '11px', borderRadius: 8, border: `1px solid ${border}`, background: 'none', color: text, fontWeight: 600, cursor: 'pointer' }}>{t('profile_cancel')}</button>
                <button onClick={addManual} disabled={saving || !manualForm.title || !manualForm.date || !manualForm.city} style={{ flex: 2, padding: '11px', borderRadius: 8, background: '#27ae60', color: 'white', fontWeight: 700, border: 'none', cursor: 'pointer' }}>
                  {saving ? t('evadmin_adding') : t('evadmin_publish')}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
