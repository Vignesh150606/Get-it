import { boardCard, canPost, statusAt } from '../domain/rules'
import type { PickupAdapter } from '../domain/adapter'
import { changeTask, type Demo, type Pickup } from './model'

export function demoAdapter(d:Demo,save:(next:Demo)=>void,now:number) {
  return {
    list(scope){
      return d.tasks.filter(t=>scope==='open'?statusAt(t,now)==='open':scope==='mine'?t.requester===d.who:t.volunteer===d.who)
        .map(t=>({...boardCard(t),status:statusAt(t,now)}))
    },
    create(fields){
      if(!canPost(d.tasks,d.who,now))throw Error('Three open requests are already posted.')
      const task:Pickup={...fields,id:crypto.randomUUID(),requester:d.who,volunteer:null,status:'open',events:[{label:'Posted',at:now}]}
      save({...d,tasks:[task,...d.tasks]})
      return task.id
    },
    act(id,action){save(changeTask(d,id,action,Date.now()))},
  } satisfies PickupAdapter
}
