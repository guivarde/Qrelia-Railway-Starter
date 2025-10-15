import React from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function PublicTag(){
  const { id } = useParams()
  const [info, setInfo] = React.useState<any>(null)
  React.useEffect(()=>{
    (async ()=>{
      const { data: tag } = await supabase.from('tags').select('user_id').eq('id', id).single()
      if (tag?.user_id){
        const { data: p } = await supabase.from('profiles').select('full_name,blood_type,allergies,emergency_note').eq('id', tag.user_id).single()
        setInfo(p)
      }
    })()
  }, [id])
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="card max-w-lg w-full text-center">
        <h1 className="text-2xl font-semibold mb-2">{info?.full_name || 'Emergency Card'}</h1>
        <div className="grid grid-cols-2 gap-3 text-left">
          <div className="badge">Blood: {info?.blood_type || '—'}</div>
          <div className="badge">Allergies: {info?.allergies || '—'}</div>
        </div>
        <div className="mt-4 text-sm text-slate-500">{info?.emergency_note || 'Use the buttons below to contact or call.'}</div>
        <div className="mt-6 flex justify-center gap-3">
          <a className="btn-primary" href="tel:">Call</a>
          <a className="btn-outline" href="sms:">Text</a>
        </div>
      </div>
    </div>
  )
}
