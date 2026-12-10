import Agreement from './Agreement'

/* ?n= and ?e= prefill the name and email when we send someone their link. */
export default async function AgreementPage({ searchParams }: { searchParams: Promise<{ n?: string; e?: string }> }) {
  const sp = await searchParams
  return <Agreement initialName={(sp.n || '').slice(0, 80)} initialEmail={(sp.e || '').slice(0, 120)} />
}
