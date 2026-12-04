import type { Card, PickupAdapter } from '../domain/adapter'
export async function api<T>(path:string,body?:unknown):Promise<T>{
  const response=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',
    ...(body===undefined?{}:{headers:{'Content-Type':'application/json','X-Get-It':'1'},body:JSON.stringify(body)})})
  let data
  try{data=await response.json()}catch{throw Error(response.ok && response.headers.get('Content-Type')?.includes('text/html') ? 'Live mode is switched off on this static site.' : 'Live service is unavailable.')}
  if(!response.ok)throw Error(data.error || 'Live service is unavailable.')
  return data as T
}
export const liveAdapter:PickupAdapter={
  list:scope=>api<Card[]>('requests?scope='+scope),
  create:async fields=>(await api<{id:string}>('requests',fields)).id,
  act:async(id,action)=>{await api('requests/'+id,{action})},
}
