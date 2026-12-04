import { useEffect,useState } from 'react'
type Prompt=Event & {prompt:()=>Promise<void>}
export function Install(){
  const [event,setEvent]=useState<Prompt|null>(null)
  useEffect(()=>{
    const capture=(e:Event)=>{e.preventDefault();setEvent(e as Prompt)}
    const clear=()=>setEvent(null)
    window.addEventListener('beforeinstallprompt',capture)
    window.addEventListener('appinstalled',clear)
    return ()=>{window.removeEventListener('beforeinstallprompt',capture);window.removeEventListener('appinstalled',clear)}
  },[])
  return event?<button className="back" onClick={()=>{void event.prompt().finally(()=>setEvent(null))}}>Install app</button>:null
}
