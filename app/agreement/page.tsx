import Link from 'next/link'
import Agreement from './Agreement'
import { PROGRAMS, PROGRAM_IDS, isProgram } from '@/lib/agreement/terms'

/* /agreement is the starting page: pick the programme, then read and sign its agreement.
   ?n= and ?e= prefill the name and email when we send someone their link, and they carry through. */
export default async function AgreementPage({ searchParams }: { searchParams: Promise<{ p?: string; n?: string; e?: string }> }) {
  const sp = await searchParams
  const n = (sp.n || '').slice(0, 80), e = (sp.e || '').slice(0, 120)
  if (isProgram(sp.p)) return <Agreement program={sp.p} initialName={n} initialEmail={e} />
  const qs = (p: string) => `/agreement?p=${p}${n ? `&n=${encodeURIComponent(n)}` : ''}${e ? `&e=${encodeURIComponent(e)}` : ''}`
  return (
    <>
      <header className="sg-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/the5th-global-logo-plum.png" alt="The5th Global Consulting" width={160} height={32} />
      </header>
      <main className="ag-wrap" id="main">
        <h1>Choose your programme</h1>
        <p className="ag-lead">Pick the programme you joined. You will read its agreement, tick the boxes, sign, and download your signed copy.</p>
        <ul className="ag-choices">
          {PROGRAM_IDS.map((id) => (
            <li key={id}>
              <Link className="ag-choice" href={qs(id)}>
                <span className="ag-choice__kind">{PROGRAMS[id].kind}</span>
                <span className="ag-choice__name">{PROGRAMS[id].name}</span>
                <span className="ag-choice__blurb">{PROGRAMS[id].blurb}</span>
                <span className="ag-choice__go">Read and sign this agreement</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
