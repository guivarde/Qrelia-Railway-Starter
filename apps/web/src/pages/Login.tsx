import React from 'react'
import { supabase } from '../lib/supabase'

export default function Login(){
  const [email, setEmail] = React.useState('')
  const [sent, setSent] = React.useState(false)
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithOtp({ email })
    if (error) alert(error.message); else setSent(true)
  }
  return (
    <div className="card max-w-md mx-auto">
      <h1 className="text-2xl font-semibold mb-2">Sign in</h1>
      <p className="text-slate-500 mb-4">We’ll email you a magic link.</p>
      {sent ? <div className="badge">Check your inbox</div> : (
        <form onSubmit={send} className="space-y-3">
          <div><label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
          <button className="btn-primary w-full">Send magic link</button>
        </form>
      )}
    </div>
  )
}
