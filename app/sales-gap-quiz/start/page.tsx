import Top from '../Top'
import Quiz from './Quiz'

export const metadata = { title: 'Sales Gap Quiz | The5th', robots: { index: false, follow: true }, alternates: { canonical: '/sales-gap-quiz' } }

export default function StartPage() {
  return (<><Top /><Quiz /></>)
}
