import React from 'react'
import { supabase } from '../lib/supabase'
import { postJSON } from '../lib/api'

export default function Claim(){
  const [tagId, setTagId] = React.useState('')
  const [token, setToken] = React.useState('')
  const [status, setStatus] = React.useState('')

  const claim = async (e: React.FormEvent) => {
    e.preventDefault()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return setStatus('Please login first.')
    try {
      await postJSON('/tags/claim', { tag_id: tagId, activation_token: token, user_id: user.id })
      setStatus('✅ Tag claimed')
    } catch(e:any){
      setStatus('❌ ' + e.message)
    }
  }

  return (
    <div className="card max-w-md mx-auto">
      <h1 className="text-xl font-semibold mb-2">Claim your Tag</h1>
      <form onSubmit={claim} className="space-y-3">
        <div><label>Tag ID</label><input value={tagId} onChange={e=>setTagId(e.target.value)} required/></div>
        <div><label>Activation token</label><input value={token} onChange={e=>setToken(e.target.value)} required/></div>
        <button className="btn-primary w-full">Claim</button>
      </form>
      {status && <div className="mt-3 text-sm">{status}</div>}
    </div>
  )
}
