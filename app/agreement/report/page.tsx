import { getSupabaseAdmin } from '@/lib/supabase'
import { verifyId } from '@/lib/agreement/token'
import { monthOptions } from '@/lib/agreement/report'
import { GUARANTEE_X, REGION_CURRENCY, hasGuarantee, signedVersion, type Region } from '@/lib/agreement/terms'
import ReportForm from './ReportForm'

export const dynamic = 'force-dynamic'

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ id?: string; t?: string }> }) {
  const { id = '', t = '' } = await searchParams
  const bad = !/^[0-9a-f-]{36}$/i.test(id) || !verifyId(id, t)
  const db = getSupabaseAdmin()
  const { data: ag } = bad ? { data: null } : await db.from('agreements').select('id,name,signed_at,region,program,terms_version').eq('id', id).single()
  if (!ag) return (
    <main className="ag-wrap" id="main"><h1>This link is not valid</h1><p className="ag-lead">Use the revenue report link from your signed agreement email, or reply to that email and we will send it again.</p></main>
  )
  const { data: rows } = await db.from('agreement_revenue_reports').select('month,amount,currency,new_clients,status,admin_note').eq('agreement_id', id).order('month', { ascending: false })
  return <ReportForm id={id} t={t} name={ag.name} months={monthOptions(new Date(ag.signed_at))} history={rows || []} x={hasGuarantee(signedVersion(ag.program || 'collective', ag.terms_version)) ? GUARANTEE_X : null} defaultCurrency={REGION_CURRENCY[ag.region as Region] || 'USD'} />
}
