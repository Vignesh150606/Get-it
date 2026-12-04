import { digest, Failure, type Env } from './http'

export const day = 86_400_000
// Strict per-person caps over a rolling day, counted in D1. Change the numbers here.
export const daily = { post: 8, priority: 2, accept: 8, drop: 3, report: 5, profile: 20, signin: 20 }
export type Kind = keyof typeof daily

// A scrambled form of the Google account ID, so caps and complaint holds survive account deletion
// without keeping the ID itself.
export const actorKey = (sub: string, env: Env) => digest(env.NONCE_SECRET + ':actor:' + sub)

export const under = (kind: Kind) => `(SELECT count(*) FROM activity WHERE actor=? AND kind='${kind}' AND at>?)<${daily[kind]}`

export async function used(env: Env, actor: string, kind: Kind) {
  const count = await env.DB.prepare('SELECT count(*) AS c FROM activity WHERE actor=? AND kind=? AND at>?').bind(actor, kind, Date.now() - day).first<number>('c')
  return (count ?? 0) >= daily[kind]
}

// Short bursts are refused by Cloudflare's rate limit bindings before the database is touched.
// They are approximate and counted per Cloudflare location, so the daily caps above remain the hard limit.
export interface Limiter { limit(options: { key: string }): Promise<{ success: boolean }> }
export async function throttle(limiter: Limiter | undefined, key: string) {
  if (limiter && !(await limiter.limit({ key })).success) throw new Failure(429, 'Too many requests. Wait a minute and try again.')
}
