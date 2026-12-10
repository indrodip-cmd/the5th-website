import crypto from 'node:crypto'
const SECRET = process.env.SESSION_SECRET || process.env.CRON_SECRET || 'the5th-agreement-secret'
export function signId(id: string): string {
  return crypto.createHmac('sha256', SECRET).update(`agreement:${id}`).digest('base64url')
}
export function verifyId(id: string, token: string): boolean {
  const a = Buffer.from(signId(id)), b = Buffer.from(String(token || ''))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
export const pdfUrl = (id: string) => `/api/agreement/pdf?id=${encodeURIComponent(id)}&t=${encodeURIComponent(signId(id))}`
export const reportUrl = (id: string) => `/agreement/report?id=${encodeURIComponent(id)}&t=${encodeURIComponent(signId(id))}`
