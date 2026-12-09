/* Sales Gap Quiz: shared settings. */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://the5thglobal.consulting').replace(/\/$/, '')

/* Where "Book a call" goes. Change here to repoint every button, the PDF and the email. */
export const BOOK_CALL_URL = 'https://cal.com/indrodip-ghosh-ut1vxh/1-1-consultation'

export const bookUrl = (src: string) => `${BOOK_CALL_URL}${BOOK_CALL_URL.includes('?') ? '&' : '?'}utm_source=sales-gap-quiz&utm_medium=${encodeURIComponent(src)}&utm_campaign=sales-gap`
export const resultsUrl = (code: string, name: string) => `${SITE}/sales-gap-quiz/thank-you?c=${code}&n=${encodeURIComponent(name)}`
export const pdfUrl = (code: string, name: string) => `${SITE}/api/sales-gap/pdf?c=${code}&n=${encodeURIComponent(name)}`

export const BAND_LABEL = { critical: 'Critical leaks', leaking: 'Leaking', uneven: 'Solid but uneven', strong: 'Strong' } as const
export const DIM_BAND_LABEL = { strong: 'Strong', developing: 'Developing', weak: 'Needs attention' } as const
export const BAND_COLOR = { critical: '#BE3E3E', leaking: '#D4692F', uneven: '#D2A02F', strong: '#4F9A72' } as const
export const DIM_BAND_COLOR = { strong: '#4F9A72', developing: '#D2A02F', weak: '#D4692F' } as const
