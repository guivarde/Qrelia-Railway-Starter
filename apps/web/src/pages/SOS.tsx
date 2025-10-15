import React from 'react'
import { postJSON } from '../lib/api'

export default function SOS(){
  const [status, setStatus] = React.useState<string>('')
  const [tagId, setTagId] = React.useState<string>('')
  const send = async () => {
    setStatus('Sending...')
    let coords: any = {}
    try {
      const pos = await new Promise<GeolocationPosition>((res,rej)=>navigator.geolocation.getCurrentPosition(res,rej))
      coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
    } catch {}
    try {
      await postJSON('/alerts/send', { tag_id: tagId, location: coords })
      setStatus('✅ Alert sent')
    } catch(e:any){
      setStatus('❌ ' + e.message)
    }
  }
  return (
    <div className="card max-w-md mx-auto space-y-3">
      <h1 className="text-xl font-semibold">Emergency SOS</h1>
      <input placeholder="Your active Tag ID" value={tagId} onChange={e=>setTagId(e.target.value)} />
      <button className="btn-primary w-full" onClick={send}>Send Alert</button>
      {status && <div className="text-sm">{status}</div>}
    </div>
  )
}
