import type { z } from 'zod'
import { boardCard, type requestInput, type Status, type Action } from './rules'

export type RequestFields=z.output<typeof requestInput>
export type Card=ReturnType<typeof boardCard> & {status:Status}
export type Scope='open'|'mine'|'fetches'
export interface PickupAdapter {
  list(scope:Scope): Card[] | Promise<Card[]>
  create(fields:RequestFields): string | Promise<string>
  act(id:string,action:Action): void | Promise<void>
}
