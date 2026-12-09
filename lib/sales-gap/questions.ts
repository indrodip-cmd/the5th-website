/* Sales Gap Quiz: question bank. Deterministic, no AI.
   25 multiple-choice questions across 6 sales dimensions. Every option carries a 0-3
   strength score. `v` on the four numbers questions is the midpoint used for the
   revenue illustration. `flag` is the sentence shown in the report when the chosen
   answer scores 0 or 1 (a leak). */

export type DimId = 'lead' | 'prep' | 'disc' | 'pitch' | 'close' | 'follow'
export const DIM_IDS: DimId[] = ['lead', 'prep', 'disc', 'pitch', 'close', 'follow']

export interface Opt { t: string; s: 0 | 1 | 2 | 3; v?: number }
export interface Q { id: string; dim: DimId; text: string; opts: Opt[]; flag: string }

export const QUESTIONS: Q[] = [
  /* Lead quality and volume (4) */
  { id: 'bookings', dim: 'lead', text: 'How many sales calls do you have booked in a typical month?',
    opts: [{ t: 'Fewer than 5', s: 0, v: 3 }, { t: '5 to 10', s: 1, v: 8 }, { t: '11 to 25', s: 2, v: 18 }, { t: 'More than 25', s: 3, v: 35 }],
    flag: 'Your calendar does not carry enough conversations. Even a perfect close rate cannot fix a thin pipeline.' },
  { id: 'source', dim: 'lead', text: 'Where do most of your booked calls come from?',
    opts: [{ t: 'It is unpredictable, some months are empty', s: 0 }, { t: 'Cold outreach I do myself', s: 1 }, { t: 'Paid ads or a funnel', s: 2 }, { t: 'Referrals and content that attract the right people', s: 3 }],
    flag: 'Your call flow depends on effort you must repeat every week, or on luck. That makes revenue swing and forces you to take any call you can get.' },
  { id: 'fit', dim: 'lead', text: 'How many of the people you speak to are a real fit for your offer?',
    opts: [{ t: 'Almost all of them', s: 3 }, { t: 'About half', s: 2 }, { t: 'A third or fewer', s: 1 }, { t: 'I honestly do not know', s: 0 }],
    flag: 'A large share of your calls go to people who were never going to buy. That drains energy, lowers your close rate and makes you feel you are bad at selling when the real issue is who you talk to.' },
  { id: 'icp', dim: 'lead', text: 'Do you screen people before they can book a call?',
    opts: [{ t: 'Yes, with written criteria and application questions', s: 3 }, { t: 'A few basic questions', s: 2 }, { t: 'Only in my head', s: 1 }, { t: 'No, anyone can book', s: 0 }],
    flag: 'Nothing stands between your calendar and the wrong people. Screening is the cheapest way to raise your close rate.' },

  /* Call prep and show-ups (4) */
  { id: 'show', dim: 'prep', text: 'Of the calls that get booked, how many actually happen?',
    opts: [{ t: 'Fewer than half', s: 0, v: 40 }, { t: 'About 6 in 10', s: 1, v: 60 }, { t: 'About 3 in 4', s: 2, v: 75 }, { t: '9 in 10 or more', s: 3, v: 90 }],
    flag: 'A big slice of the calls you earn never take place. Each no-show is a lead you paid for with time or money and got nothing from.' },
  { id: 'reminders', dim: 'prep', text: 'What happens between someone booking and the call?',
    opts: [{ t: 'Nothing, they just get the calendar invite', s: 0 }, { t: 'I chase people by hand when I remember', s: 1 }, { t: 'One automatic reminder', s: 2 }, { t: 'A sequence of reminders plus a short pre-call form or video', s: 3 }],
    flag: 'Your booked-to-attended gap has no system behind it. People who forget, or never cared enough to commit, slip through.' },
  { id: 'research', dim: 'prep', text: 'Do you review a prospect before you get on the call?',
    opts: [{ t: 'Every time, with notes on their business and goals', s: 3 }, { t: 'A quick look at their profile', s: 2 }, { t: 'Rarely', s: 1 }, { t: 'Never, I go in cold', s: 0 }],
    flag: 'You open calls without context, so the first ten minutes go on basics and you sound like everyone else they have spoken to.' },
  { id: 'gap', dim: 'prep', text: 'How long is the wait between someone booking and the call?',
    opts: [{ t: 'Same day to 2 days', s: 3 }, { t: '3 to 5 days', s: 2 }, { t: '1 to 2 weeks', s: 1 }, { t: 'More than 2 weeks', s: 0 }],
    flag: 'Long waits kill momentum. Interest decays by the day, and a prospect who booked in a burst of motivation is a different person a fortnight later.' },

  /* Discovery and diagnosis (4) */
  { id: 'talk', dim: 'disc', text: 'On a typical call, who does most of the talking?',
    opts: [{ t: 'Mostly me, explaining what I do', s: 0 }, { t: 'Me, about 60 percent', s: 1 }, { t: 'About half and half', s: 2 }, { t: 'The prospect, about 70 percent', s: 3 }],
    flag: 'You are presenting before you are diagnosing. People buy when they hear themselves describe the problem, not when they hear you describe the solution.' },
  { id: 'cost', dim: 'disc', text: 'Do you help the prospect put a number on what their problem costs them?',
    opts: [{ t: 'Always, in their own words and figures', s: 3 }, { t: 'Sometimes', s: 2 }, { t: 'I mention it but do not get specific', s: 1 }, { t: 'No, we mostly talk about the solution', s: 0 }],
    flag: 'Without a cost of inaction in their own numbers, your price is compared to nothing, so it always feels too high.' },
  { id: 'decider', dim: 'disc', text: 'Before you pitch, do you confirm who decides and that the budget exists?',
    opts: [{ t: 'Yes, every call, early', s: 3 }, { t: 'Usually, if it comes up', s: 2 }, { t: 'Only at the end', s: 1 }, { t: 'No, I find out after', s: 0 }],
    flag: 'You discover blockers such as a partner who must agree or a budget that is not there after you have already pitched, which is the most expensive time to find out.' },
  { id: 'flow', dim: 'disc', text: 'Do you follow a repeatable question flow on calls?',
    opts: [{ t: 'Yes, a written framework I have refined', s: 3 }, { t: 'A rough structure in my head', s: 2 }, { t: 'I go with the flow', s: 1 }, { t: 'Every call is completely different', s: 0 }],
    flag: 'With no structure, your results depend on your mood and the prospect. A weak call and a strong call look the same from the inside.' },

  /* Offer and pricing power (4) */
  { id: 'price', dim: 'pitch', text: 'What is the price of your main offer (in US dollars or the local equivalent)?',
    opts: [{ t: 'Under $500', s: 0, v: 300 }, { t: '$500 to $1,500', s: 1, v: 1000 }, { t: '$1,500 to $4,000', s: 2, v: 2500 }, { t: 'Over $4,000', s: 3, v: 6000 }],
    flag: 'Your price sits in a range where you need many more clients to hit the same revenue, and where buyers treat you as a commodity.' },
  { id: 'pitchstyle', dim: 'pitch', text: 'How do you present your offer?',
    opts: [{ t: 'I tie it to what they told me, step by step', s: 3 }, { t: 'A standard pitch with a few tweaks', s: 2 }, { t: 'A list of everything included', s: 1 }, { t: 'I improvise and it often rambles', s: 0 }],
    flag: 'Your pitch describes what you sell instead of what they said they need. A feature list gives the buyer homework.' },
  { id: 'oneline', dim: 'pitch', text: 'Could a prospect repeat your offer to a friend in one sentence?',
    opts: [{ t: 'Yes, it is simple and specific', s: 3 }, { t: 'Probably', s: 2 }, { t: 'Unlikely, it has many parts', s: 1 }, { t: 'No, people often ask what I actually do', s: 0 }],
    flag: 'If people cannot repeat your offer, they cannot refer it and they cannot justify it to themselves. Confusion is the quiet reason many people say they need to think about it.' },
  { id: 'proof', dim: 'pitch', text: 'Do you use proof on your calls (client results, case stories)?',
    opts: [{ t: 'Yes, matched to the prospect situation', s: 3 }, { t: 'A couple of general examples', s: 2 }, { t: 'I have results but rarely share them', s: 1 }, { t: 'I do not have much proof yet', s: 0 }],
    flag: 'Your claims have nothing behind them on the call. Proof is what turns I can help into people like me got results.' },

  /* Objections and closing (5) */
  { id: 'closerate', dim: 'close', text: 'Of the calls you take, how many turn into paying clients?',
    opts: [{ t: 'I do not track it', s: 0, v: 10 }, { t: 'Under 15 percent', s: 1, v: 10 }, { t: '15 to 30 percent', s: 2, v: 22 }, { t: 'More than 30 percent', s: 3, v: 38 }],
    flag: 'Too few of your conversations end in a yes, or you do not know the number, which means you cannot improve it on purpose.' },
  { id: 'think', dim: 'close', text: 'A prospect says I need to think about it. What do you do?',
    opts: [{ t: 'Say fine and wait for them', s: 0 }, { t: 'Offer a discount to move them', s: 1 }, { t: 'Send more information', s: 2 }, { t: 'Ask what exactly they need to think through, and book the next step', s: 3 }],
    flag: 'I need to think about it is the biggest silent deal-killer, and you currently have no response that moves it forward.' },
  { id: 'priceobj', dim: 'close', text: 'When someone says it is too expensive, how do you handle it?',
    opts: [{ t: 'I drop the price or add bonuses', s: 0 }, { t: 'I defend the price with more features', s: 1 }, { t: 'I explain the value again', s: 2 }, { t: 'I return to their cost of the problem and ask what changes the decision', s: 3 }],
    flag: 'You answer a price objection with a price move. That teaches buyers that your first price was negotiable.' },
  { id: 'ask', dim: 'close', text: 'Do you ask directly for the decision at the end of every call?',
    opts: [{ t: 'Yes, clearly, with a next step', s: 3 }, { t: 'Most of the time', s: 2 }, { t: 'I hint and see how they react', s: 1 }, { t: 'I rarely ask, it feels pushy', s: 0 }],
    flag: 'You leave the final step to the prospect. Most people will not take it without a clear, comfortable invitation.' },
  { id: 'discount', dim: 'close', text: 'How often do you discount to win a client?',
    opts: [{ t: 'Never, I hold my price', s: 3 }, { t: 'Rarely, and only for a reason', s: 2 }, { t: 'Often', s: 1 }, { t: 'Almost every deal', s: 0 }],
    flag: 'Discounting is a habit that trains your market to wait for a deal, and it quietly cuts your real revenue per client.' },

  /* Follow-up and systems (4) */
  { id: 'fu', dim: 'follow', text: 'What happens after a call that does not close?',
    opts: [{ t: 'Nothing, I move on', s: 0 }, { t: 'One message, and I hope', s: 1 }, { t: 'A few messages when I remember', s: 2 }, { t: 'A planned follow-up sequence with value in each step', s: 3 }],
    flag: 'Most sales happen after the first no, and you are not there for it. Silence after a call reads as lack of interest.' },
  { id: 'touches', dim: 'follow', text: 'How many follow-up touches do you make before you stop?',
    opts: [{ t: 'None or one', s: 0 }, { t: 'Two', s: 1 }, { t: 'Three to four', s: 2 }, { t: 'Five or more, over several weeks', s: 3 }],
    flag: 'You stop chasing right when many buyers are about to be ready. Persistence with value, not pressure, is where late deals come from.' },
  { id: 'crm', dim: 'follow', text: 'How do you track prospects and where each one stands?',
    opts: [{ t: 'A CRM or pipeline updated after every call', s: 3 }, { t: 'A spreadsheet', s: 2 }, { t: 'Notes and my inbox', s: 1 }, { t: 'My memory', s: 0 }],
    flag: 'Prospects fall through the cracks because nothing reminds you who needs what, and when. Every forgotten lead is revenue you already earned the right to ask for.' },
  { id: 'review', dim: 'follow', text: 'How often do you review your sales numbers or call recordings?',
    opts: [{ t: 'Every week', s: 3 }, { t: 'Monthly', s: 2 }, { t: 'Rarely', s: 1 }, { t: 'Never', s: 0 }],
    flag: 'You are not learning from your own calls. The fastest sales improvement comes from reviewing what you already did.' },
]

export const Q_COUNT = QUESTIONS.length // 25
