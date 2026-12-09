import MetaPixel from '../10k-roadmap/india/MetaPixel'
import Clarity from '../10k-roadmap/india/Clarity'

/* /india is the public India landing URL (the funnel pages live under
   /10k-roadmap/india and load the pixel from that layout). */
export default function IndiaLandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MetaPixel />
      <Clarity />
      {children}
    </>
  )
}
