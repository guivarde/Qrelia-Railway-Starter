import React from 'react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'

export default function Dashboard(){
  const [profile, setProfile] = React.useState<any>(null)
  const [contacts, setContacts] = React.useState<any[]>([])
  const [tags, setTags] = React.useState<any[]>([])

  React.useEffect(()=>{
    supabase.auth.getUser().then(async ({ data })=>{
      const uid = data.user?.id
      if(!uid) return
      const { data: p } = await supabase.from('profiles').select('*').eq('id', uid).single()
      setProfile(p)
      const { data: c } = await supabase.from('contacts').select('*').eq('user_id', uid)
      setContacts(c||[])
      const { data: t } = await supabase.from('tags').select('*').eq('user_id', uid)
      setTags(t||[])
    })
  }, [])

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="card">
        <h2 className="font-semibold mb-2">Profile</h2>
        {profile ? (
          <div className="space-y-1 text-sm">
            <div><b>Name:</b> {profile.full_name||'—'}</div>
            <div><b>Blood:</b> {profile.blood_type||'—'}</div>
            <div><b>Allergies:</b> {profile.allergies||'—'}</div>
            <div><b>Medications:</b> {profile.medications||'—'}</div>
          </div>
        ) : <div className="text-slate-500">Complete your profile.</div>}
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold">Contacts</h2>
          <Link to="#" className="btn-outline text-sm">Add</Link>
        </div>
        <ul className="space-y-2">
          {contacts.map(c=>(
            <li key={c.id} className="flex items-center justify-between gap-2">
              <span className="badge">{c.channel}</span>
              <span className="text-sm truncate">{c.value}</span>
              <span className="text-sm">{c.is_verified? '✅ Verified' : '⏳ Pending'}</span>
            </li>
          ))}
          {!contacts.length && <div className="text-slate-500 text-sm">No contacts yet.</div>}
        </ul>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold">Tags</h2>
          <Link to="/claim" className="btn-outline text-sm">Claim</Link>
        </div>
        <ul className="space-y-2">
          {tags.map(t=>(
            <li key={t.id} className="flex items-center justify-between gap-2">
              <span className="text-sm font-mono">{t.id}</span>
              <span className="badge">{t.status}</span>
              <Link to={`/tag/${t.id}`} className="text-accent text-sm">View</Link>
            </li>
          ))}
          {!tags.length && <div className="text-slate-500 text-sm">No tags yet.</div>}
        </ul>
        <div className="mt-4">
          <Link to="/sos" className="btn-primary w-full text-center">Send SOS</Link>
        </div>
      </div>
    </div>
  )
}
