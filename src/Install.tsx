import {useEffect, useState} from 'react'
import {brand} from './config/brand'

type InstallPrompt = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>
}
export function Install({show}: {show: boolean}) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [installed, setInstalled] = useState(() => matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & {standalone?:boolean}).standalone))
  const [message, setMessage] = useState('')
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const android = /Android/i.test(navigator.userAgent)
  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt) }
    const done = () => { setInstalled(true); setPrompt(null) }
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', capture)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  if (!show || installed || (!ios && !android && !prompt)) return null
  async function install() {
    if (!prompt) return
    setPrompt(null)
    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      setMessage(choice.outcome === 'accepted' ? 'Install request accepted.' : 'You can install later from the browser menu.')
    } catch { setMessage('Use the install option in your browser menu.') }
  }
  return <aside className="wrap installCard" aria-labelledby="install-title"><h2 id="install-title">Add {brand.name} to your home screen</h2>
    {ios ? <p>Open this site in Safari. Tap Share, then Add to Home Screen. If offered, turn on Open as Web App and tap Add.</p> :
      prompt ? <button className="button" onClick={install}>Install app</button> :
      <p>In Chrome on Android, open the browser menu and choose Add to home screen or Install app when available.</p>}
    {message && <p role="status">{message}</p>}</aside>
}
