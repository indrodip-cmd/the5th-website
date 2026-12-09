/* Sales Gap Quiz: copy for each dimension. Everything the report says is written
   here and picked by score, so the report is instant, deterministic and consistent. */
import type { DimId } from './questions'

export interface Fix { title: string; body: string }
export interface Dim {
  id: DimId
  name: string
  archetype: string
  tagline: string
  what: string
  strong: string
  developing: string
  weak: string
  cost: string
  signs: string[]
  fixes: Fix[]          /* the first two are shown in full; the rest are teased and locked */
  locked: string[]      /* titles of the fixes revealed on the call */
}

export const DIMS: Record<DimId, Dim> = {
  lead: {
    id: 'lead', name: 'Lead Quality and Volume', archetype: 'The Empty Calendar',
    tagline: 'Your selling is not the first problem. Who and how many get to your calls is.',
    what: 'How many conversations you have, where they come from, and whether the people on them could actually buy from you.',
    strong: 'You have a steady stream of the right people reaching your calendar. This is a real asset: most of your effort can go into the conversation itself.',
    developing: 'Your pipeline works but is uneven. Some weeks are full and some are thin, and a share of your calls go to people who were never a fit. Tightening who gets in will lift every number below it.',
    weak: 'Your biggest constraint is the front of the funnel. Too few calls, or too many calls with the wrong people, means even good selling produces little. No script fixes a pipeline problem.',
    cost: 'Sales is a multiplication: calls x show rate x close rate x price. If the first number is small or full of poor fits, every other improvement is multiplied by something too small to matter. This is also the leak that hurts your confidence most, because bad-fit calls feel like personal failure when they are a targeting problem.',
    signs: ['Some months feel busy and others silent, with no clear reason.', 'You leave calls thinking they were never going to buy.', 'You take most calls that are offered, because you cannot afford to be choosy.'],
    fixes: [
      { title: 'Write your disqualifiers down', body: 'List five facts that make someone a poor fit (budget, stage, goal, role, timing). Add two of them as required questions on your booking page. Every poor-fit call you prevent gives time back to a good one.' },
      { title: 'Track source, not just volume', body: 'For the next ten calls, note where each person came from and whether they bought. One source almost always produces most of your clients. That is where your effort should go.' },
    ],
    locked: ['The qualifying question set that removes poor fits before the call', 'The one source to double down on, and the two to drop', 'A simple weekly volume target tied to your revenue goal'],
  },
  prep: {
    id: 'prep', name: 'Call Prep and Show-Ups', archetype: 'The No-Show Magnet',
    tagline: 'You earn calls that never happen, and you walk into the ones that do without context.',
    what: 'What happens between someone booking and the call: reminders, commitment, speed and your own preparation.',
    strong: 'People show up and you arrive ready. This protects every other part of your sales process.',
    developing: 'Most calls happen, but there is still leakage in the booked-to-attended gap, and your preparation depends on how busy you are that day.',
    weak: 'You are losing a significant share of calls before they start, and the ones that happen begin without context. This is the cheapest leak to fix and often returns the fastest result.',
    cost: 'Every no-show is a lead you already paid for. A 60 percent show rate means four in ten of your earned conversations produce nothing. Unprepared calls also spend their first minutes on basics, which signals you are one more person selling something.',
    signs: ['You regularly sit waiting on a call nobody joins.', 'You schedule people a week or more away.', 'You start calls by asking what they do.'],
    fixes: [
      { title: 'Shorten the wait', body: 'Offer slots within 48 hours first. Momentum from the moment of booking is your strongest ally, and every extra day lowers attendance.' },
      { title: 'Add a two-step reminder', body: 'Send a confirmation immediately and a reminder 24 hours before, then a short message one hour before. Include one line about what they will get from the call, so attending feels like a benefit, not a chore.' },
    ],
    locked: ['A pre-call video or form that makes people commit before they arrive', 'A 10-minute research routine that makes every call feel personal', 'The no-show recovery message that books a second chance'],
  },
  disc: {
    id: 'disc', name: 'Discovery and Diagnosis', archetype: 'The Presenter',
    tagline: 'You explain before you understand, so the prospect never sells themselves.',
    what: 'The quality of your questions: how deeply you understand the problem, its cost, who decides and what budget exists.',
    strong: 'You let the prospect do the talking and you uncover what the problem is costing them. This is where most great closers win the call.',
    developing: 'You ask good questions some of the time. Without a consistent structure, your best calls are strong and your worst calls feel like pitches.',
    weak: 'You are doing most of the talking and presenting before you have diagnosed. Prospects leave without having heard themselves describe their problem, which is what actually makes people buy.',
    cost: 'People are persuaded by their own words, not yours. If the cost of the problem has not been said out loud in their numbers, your price has nothing to be compared against, and the answer to any price is too much.',
    signs: ['You finish calls feeling you explained everything well and they still said no.', 'You learn about a budget or partner problem only after the pitch.', 'You cannot say what the prospect said their problem costs per month.'],
    fixes: [
      { title: 'Use the 70/30 rule', body: 'Aim for the prospect speaking about 70 percent of the time for the first half of the call. Record one call and measure it honestly. Most people find they talk far more than they believed.' },
      { title: 'Ask the cost question', body: 'Add one question to every call: what is this costing you each month, in money, time or stress, if nothing changes? Write the number down and repeat it back to them before you ever mention your price.' },
    ],
    locked: ['The 9-question discovery flow in the order that creates the buying decision', 'How to confirm decision-maker and budget without sounding like an interrogation', 'The recap script that makes them restate their own reason to buy'],
  },
  pitch: {
    id: 'pitch', name: 'Offer and Pricing Power', archetype: 'The Undersold Expert',
    tagline: 'The offer is not landing as clearly, or as valuably, as it should.',
    what: 'How clear your offer is, how you present it, the proof behind it and how confident your price is.',
    strong: 'Your offer is clear, matched to the buyer and backed by proof. You are positioned to hold your price.',
    developing: 'People understand roughly what you do, but your pitch is not consistently built around what they told you and proof is not always on hand.',
    weak: 'The offer is hard to repeat, the pitch lists features instead of outcomes, and proof is thin or unused. This keeps your price low and your objections high.',
    cost: 'A confused buyer does not say I am confused. They say I need to think about it. A low price attracts price-sensitive buyers and forces you to win many more clients for the same revenue.',
    signs: ['People ask you to explain what you do again.', 'Your pitch runs long and changes from call to call.', 'You feel pressure to justify your price with extras.'],
    fixes: [
      { title: 'Write the one-sentence offer', body: 'Complete this: I help [specific person] get [specific result] in [timeframe] without [main pain]. Test it on three people and keep rewriting until they can repeat it back.' },
      { title: 'Match one proof story to each type of prospect', body: 'Prepare three short client stories: the situation, what changed, the result in numbers. Choose the one closest to the person on the call, and tell it right after you have confirmed their problem.' },
    ],
    locked: ['The pitch structure that mirrors the prospect own words back to them', 'A pricing and packaging check that shows if you are leaving margin behind', 'How to present price so it feels small next to the cost of the problem'],
  },
  close: {
    id: 'close', name: 'Objections and Closing', archetype: 'The Almost-Closer',
    tagline: 'The conversation goes well and then it quietly stops at the decision.',
    what: 'How you handle the moment of decision: asking, think-it-over, price objections and discounting.',
    strong: 'You ask for the decision clearly and handle objections calmly without moving your price. This is a high-leverage skill and you have it.',
    developing: 'You close some deals well, but certain objections still catch you out or you hesitate to ask. Close rate is the biggest lever, so even small improvements pay quickly.',
    weak: 'Your calls fade out at the end. You wait, hint or discount instead of leading the decision, so interested people drift away without a yes or a no.',
    cost: 'A prospect who is almost ready needs a guide, not a salesperson who goes quiet. Each point of close rate is worth more than most marketing you could buy, and discounting lowers revenue per sale permanently.',
    signs: ['Calls end with I will get back to you and then silence.', 'You mention discounts or bonuses before they ask.', 'You are unsure of your actual close rate.'],
    fixes: [
      { title: 'Always book the next step', body: 'Never end a call without a date. If the answer is not yes, agree on exactly when you will speak again and what they will have decided by then. A scheduled follow-up turns maybe into an answer.' },
      { title: 'Respond to I need to think with a question', body: 'Say: of course, what specifically do you want to think through? Whatever they name is the real objection. Deal with that one thing, then ask again.' },
    ],
    locked: ['Word-for-word responses to the five objections that cost you the most', 'The price conversation that holds your number without sounding defensive', 'A closing sequence that makes asking feel natural, not pushy'],
  },
  follow: {
    id: 'follow', name: 'Follow-Up and Systems', archetype: 'The One-Call Hope',
    tagline: 'Deals you earned are quietly dying after the call.',
    what: 'What happens after the call: follow-up, tracking, and reviewing your own numbers.',
    strong: 'You follow up with consistency and learn from your numbers. Late deals reach you because you are still there when they are ready.',
    developing: 'You follow up sometimes and track loosely. A bit more structure would recover a meaningful number of deals.',
    weak: 'After a call that does not close, you go silent. Without tracking or review, interested people disappear and you repeat the same mistakes.',
    cost: 'A large share of sales happens after the first no, from people who simply were not ready that day. If you stop after one message, you leave those deals to whoever follows up next. Without review, you cannot improve on purpose.',
    signs: ['You cannot list the open conversations you have right now.', 'You sent one follow-up and let it go.', 'You feel your sales results are random.'],
    fixes: [
      { title: 'Build a five-touch follow-up', body: 'Plan five touches over three weeks, each adding something useful: a result, an answer to an objection they raised, a relevant story. Never write just checking in.' },
      { title: 'Create a single pipeline list', body: 'One list with name, stage, last contact and next date. Spend ten minutes at the end of each day updating it. You will recover deals within the first week.' },
    ],
    locked: ['The five follow-up messages written for you, ready to adapt', 'A weekly 20-minute sales review that tells you what to fix next', 'The reactivation message for leads that have gone cold'],
  },
}

export const BAND_NOTE = {
  critical: 'Critical leaks. Several parts of your sales process are costing you clients every week. The good news is that the biggest gains come from the weakest areas.',
  leaking: 'Leaking. The foundations exist, but there are clear gaps that cost you sales regularly. Fixing the top two will change your month.',
  uneven: 'Solid but uneven. You are doing a lot right, and a few specific weak points are holding your numbers back.',
  strong: 'Strong. Your process is well built. The gains now come from sharpening specific areas and from leverage on the numbers.',
}
