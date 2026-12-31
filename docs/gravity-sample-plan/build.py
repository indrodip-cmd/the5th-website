"""Writes plan.html: the sample 30-day plan shown on /gravity. Emma Carter is a made-up person.
Then: node docs/gravity-sample-plan/render.cjs (makes the PDF and the page pictures)."""
import os
H=os.path.dirname(os.path.abspath(__file__))
ul=lambda a,c='':'<ul class="%s">%s</ul>'%(c,''.join('<li>%s</li>'%x for x in a))
def card(k,h,b,c=''):return '<div class="card %s"><small>%s</small><h3>%s</h3><p>%s</p></div>'%(c,k,h,b)
def col(h,a,c=''):return '<div class="card %s"><h4>%s</h4>%s</div>'%(c,h,ul(a))
def grid(n,*a):return '<div class="g g%d">%s</div>'%(n,''.join(a))
def table(head,rows,w):
    return '<table><colgroup>%s</colgroup><thead><tr>%s</tr></thead><tbody>%s</tbody></table>'%(''.join('<col style="width:%s%%">'%x for x in w),''.join('<th>%s</th>'%x for x in head),''.join('<tr>%s</tr>'%''.join('<td>%s</td>'%x for x in r) for r in rows))
note=lambda h,b,c='':'<div class="note %s"><b>%s</b><p>%s</p></div>'%(c,h,b)
quote=lambda q,b='':'<div class="quote"><p>&ldquo;%s&rdquo;</p>%s</div>'%(q,'<small>%s</small>'%b if b else '')
sub=lambda s:'<h2>%s</h2>'%s
script=lambda h,b:'<div class="say"><small>%s</small><p>%s</p></div>'%(h,b)
def week(goal,rows,done,n):
    return note('Goal this week',goal)+table(['Day','What to do','How','Time'],rows,[11,29,46,14])+sub('You are done when')+ul(done,'chk')+n
P=[]
def page(sec,t,lead,*b):P.append((sec,t,lead,''.join(b)))
A,B,C,D='Your niche','Your offer','Your clients','Your 30 days'

page(A,'Where you are now','This is what we found on our call. The whole plan is built on it.',
 grid(2,card('Your job','Operations manager','14 years in the same industry. You have led teams for 9 of them.'),
  card('Your free time','5 hours a week','Two early mornings, one lunch break, one evening and Saturday. Nothing on Sunday.'),
  card('What you want','A second income','Something of your own, built next to your job. You are not leaving your job now.'),
  card('What is stopping you','Three ideas, no offer','You have been thinking about it for two years. Nobody has been asked to buy yet.')),
 sub('Your five hours'),
 table(['Day','When','Time','Use it for'],[['Mon','6:15 am','45 min','Messages'],['Tue','Lunch','30 min','Write and post'],['Wed','7:30 pm','60 min','The main task of the week'],['Thu','6:15 am','45 min','Replies and the second post'],['Sat','9:00 am','2 hours','Calls and deep work']],[14,22,18,46]),
 note('What you told us','&ldquo;I do not want people at work to think I am leaving. And I do not want to look silly.&rdquo; So this plan starts with private messages. Public posts come second.'))

page(A,'Your niche','You had three ideas. We scored each one from 1 to 5 and picked one.',
 table(['Idea','You have done it','People ask you for it','They pay to fix it','Total'],[['<b>Help new managers lead their team</b>','5','5','4','<b>14</b>'],['Productivity coaching','4','2','2','8'],['Career change coaching','2','3','3','8']],[36,18,18,16,12]),
 quote('I help first-year managers stop taking work home.','Your niche in one line'),
 grid(2,col('This is for',['People promoted in the last 12 months','Leading 3 to 12 people','Now managing people they used to sit next to','Good at the old job, unsure in the new one']),
  col('This is not for',['Senior leaders and executives','People who want a new job','Companies that want a training day','Anyone looking for therapy or legal advice'],'w')),
 note('Why this one won','You have lived it. Three new managers at work already came to you for help, without being asked. The other two ideas are interesting, but nobody has come to you for them.'),
 note('The rule for 30 days','Do not change the niche. Every time a new idea comes, write it on a list and look at it on day 31.','k'))

page(A,'Your audience','One person to picture each time you write. We call this person the brand-new manager.',
 grid(2,card('Where they are','Months 1 to 12','The promotion was good news. Then the questions started.'),card('Their work','3 to 12 people','Office, retail, health care or operations. Often no training at all.')),
 sub('What keeps them awake'),
 '<div class="pains">'+''.join('<div><i>%d</i><p><b>&ldquo;%s&rdquo;</b>%s</p></div>'%(n+1,a,b) for n,(a,b) in enumerate([
  ('I answer emails at 11 pm, and my team still does not listen to me.','They do the team&rsquo;s work because asking feels rude.'),
  ('We used to be friends. Now they stop talking when I walk in.','They lost their group at work and nobody warned them.'),
  ('I have one hard talk to do and I keep moving it to next week.','It has been three weeks. Everyone can see the problem.'),
  ('Maybe they picked the wrong person.','They will not say this to their own boss.')]))+'</div>',
 grid(3,col('They search for',['how to manage former coworkers','how to give hard feedback','first time manager tips']),col('They read',['LinkedIn posts by other managers','Short leadership books','New manager groups'],'w'),col('They trust',['Someone who has done the job','Plain words','Real examples, not theory'])),
 note('Remember','They do not search for a coach. They search for help with one bad week. Talk about that week.'))

page(A,'Why they can trust you','You do not need a certificate to start. You need to show that you have been there.',
 sub('What you already have'),
 table(['What you did','What it proves'],[['Led teams for 9 years','You know the job from the inside'],['Got promoted over two friends','You lived the hardest part of it'],['Helped 3 new managers at work, for free','People already come to you'],['Wrote the shift handover guide your site still uses','You can make a messy thing simple']],[52,48]),
 sub('Your story, in 60 seconds'),
 script('Say it like this','&ldquo;Nine years ago I was promoted over two friends. For months I did their work and mine, because I was scared to ask. I was home by eight and still answering emails. Then I learned to have one honest talk a week. That changed my evenings. Now I help new managers do the same, so it does not take them as long as it took me.&rdquo;'),
 grid(2,col('Say this',['&ldquo;I have done this job for 9 years.&rdquo;','&ldquo;I am opening three coaching places.&rdquo;','&ldquo;Here is what helped me.&rdquo;']),col('Do not say this',['&ldquo;I am an expert.&rdquo;','&ldquo;I guarantee you a result.&rdquo;','&ldquo;I am just starting, so it is cheap.&rdquo;'],'w')),
 note('Before you start','Read your work contract. Check the rules on outside work, and never use your company&rsquo;s name, files or client list.','k'))

page(B,'Your offer','One offer, for one person, with one clear result. This is what you will sell all month.',
 '<div class="hero"><small>Private 1:1 coaching</small><b>The Calm Manager Program</b><p>Eight weeks to lead your team without taking work home.</p></div>',
 quote('I help new managers lead their team without taking work home.','Your offer sentence. Learn it by heart.'),
 grid(2,col('Where they start',['Doing the team&rsquo;s work at night','Avoiding one hard talk','Saying yes to everything','No plan for the week'],'w'),col('Where you take them',['Work is given to the right person','The hard talk is done','They can say no, politely','A 20-minute plan each Friday'])),
 sub('Why someone would say yes'),
 table(['They think','Your answer is already in the offer'],[['&ldquo;I have no time.&rdquo;','Six calls in eight weeks. One hour each.'],['&ldquo;I will not know what to say.&rdquo;','They get the words for hard talks, written down.'],['&ldquo;What if I get stuck between calls?&rdquo;','They can send you a short message.'],['&ldquo;Will this work in my job?&rdquo;','Each call uses their real week, not a course.']],[42,58]),
 note('Keep it honest','You promise the calls, the scripts and your help. You do not promise a promotion or a pay rise.'))

page(B,'What is inside it','Three steps over eight weeks. Six private calls on Zoom, 60 minutes each.',
 grid(3,'<div class="card"><small>Weeks 1 and 2</small><h3>Clear</h3>'+ul(['<b>Call 1.</b> List all the work. Mark what is not theirs.','<b>Call 2.</b> Hand over the first three tasks.'])+'</div>',
  '<div class="card w"><small>Weeks 3 to 5</small><h3>Talk</h3>'+ul(['<b>Call 3.</b> Write and practice the hard talk.','<b>Call 4.</b> Look at how it went. Plan the next one.'])+'</div>',
  '<div class="card l"><small>Weeks 6 to 8</small><h3>Hold</h3>'+ul(['<b>Call 5.</b> Set the weekly team meeting.','<b>Call 6.</b> Make a plan to keep evenings free.'])+'</div>'),
 sub('What they get'),
 ul(['Six private calls, 60 minutes each','Notes and next steps after each call','A script for hard talks, one page','A &ldquo;who does what&rdquo; sheet for the team','A Friday planning sheet, 20 minutes','Short messages between calls, Monday to Friday'],'chk two'),
 sub('How one call runs'),
 table(['Minutes','What happens'],[['0 to 10','What went well, and what did not, since last time'],['10 to 40','Work on one real problem from their week'],['40 to 55','Practice the words out loud'],['55 to 60','Write down one next step']],[24,76]),
 note('Your limits','Three clients at most this month. Six calls each is what fits in your Saturdays and Wednesday evenings. Answer messages within one working day, not at night.','k'))

page(B,'Your price','Start at a price you can say out loud. Raise it when you have proof.',
 '<div class="hero"><small>For your first 3 clients</small><b>$900</b><p>All 6 calls. Paid in full, or two payments of $450.</p></div>',
 sub('Your price ladder'),
 grid(3,card('Clients 1 to 3','$900','You are building proof. Ask each one for an honest review.'),card('Clients 4 to 6','$1,200','You have reviews and a program that has been tested.','w'),card('After that','$1,500','Only if the calls are full and people are happy.')),
 script('How to say it','&ldquo;It is $900 for the eight weeks. That is all six calls, the scripts and messages in between.&rdquo;<br><b>Then stop talking. Count to five in your head.</b>'),
 sub('If they push back'),
 table(['They say','You say'],[['&ldquo;That is a lot.&rdquo;','&ldquo;I understand. Is it the price, or are you not sure it will help?&rdquo;'],['&ldquo;Can you do it for less?&rdquo;','&ldquo;The price stays the same. You can pay in two parts.&rdquo;'],['&ldquo;I need to think.&rdquo;','&ldquo;Of course. What do you want to think about? Let us talk on Thursday.&rdquo;']],[34,66]),
 note('Never do this','Do not lower the price on the call. If money is really the problem, let them go kindly and stay in touch.'))

page(B,'Your setup','You need three things. No logo, no website, no business cards.',
 table(['What','How to do it','Time'],[['<b>1. A booking link</b>','Use a free calendar tool. Open Wednesday evening and Saturday morning only.','20 min'],['<b>2. A payment link</b>','Make two: $900 once, and $450 twice. Test both with a small payment to yourself.','30 min'],['<b>3. One simple page</b>','A shared document is enough. Copy the words below.','45 min']],[26,58,16]),
 sub('Your one page. Copy these words.'),
 '<div class="sheet"><h3>For new managers who take work home</h3><p>You were good at your job, so they made you the manager. Now you do your work and theirs.</p><p>I have led teams for 9 years. In eight weeks I help you hand over the work, have the hard talk, and get your evenings back.</p><p><b>What you get:</b> six private calls, a script for hard talks, and messages between calls.</p><p><b>Price:</b> $900, or two payments of $450.</p><span>Book a free 30-minute call</span></div>',
 grid(2,col('Do this week',['Use your own email, not your work email','Open a separate account for this money','Ask a tax adviser what you need to report']),col('Not this month',['A website','A logo','A podcast','A second offer'],'w')))

page(C,'Where your first 3 clients are','They are closer than you think. Start with people who already know your name.',
 table(['Where','Who','How many'],[['<b>People you helped</b>','The 3 new managers who came to you at work. Ask who else is in the same place.','3'],['<b>Old coworkers</b>','People from your last two jobs who now lead a team','8'],['<b>LinkedIn</b>','Your contacts with &ldquo;new role&rdquo; or &ldquo;promoted&rdquo; in the last year','6'],['<b>Two online groups</b>','Groups for new managers. Answer questions first. Do not sell there.','3']],[28,56,16]),
 note('Your number is 20','Write down 20 names before you send one message. You write to the best 10 in week 2. The rest are for next month.'),
 sub('Your list. The first six are filled in.'),
 table(['Name','How you know them','What you noticed','Step'],[['Dana','Old coworker','Promoted in March','Write'],['Marcus','Old coworker','Leads 6 people now','Write'],['Priya','LinkedIn','Posted about her first team','Comment'],['Tom','Asked you for help','Still has the hard talk to do','Call'],['Renee','Asked you for help','Knows two new managers','Ask'],['Luis','Online group','Asked about old friends at work','Answer']],[17,27,39,17]),
 grid(2,col('Good signs',['A new title in the last year','They complain about time','They ask how you did it']),col('Leave these people out',['Anyone who reports to you now','Your own boss','Clients of your company'],'w')))

page(C,'Your first message','Short, honest and about them. You are starting a talk, not selling.',
 script('1. To someone you know','&ldquo;Hi Dana, I saw you got promoted. How is the first month going, honestly?&rdquo;'),
 script('2. When they answer','&ldquo;That sounds hard. I had the same thing with my old team. What is the worst part of the week for you?&rdquo;'),
 script('3. When they tell you the problem','&ldquo;Thank you for telling me. I help new managers with exactly this. Would a free 30-minute call help? If I am not the right person, I will say so.&rdquo;'),
 script('4. To someone who may know someone','&ldquo;Hi Renee, I am starting to coach new managers who take work home. Do you know one person who is having a hard first year?&rdquo;'),
 script('5. If they do not answer, after four days','&ldquo;No need to reply if it is a busy week. I just wanted to say congratulations again.&rdquo; <b>Then stop. Do not send a third one.</b>'),
 grid(2,col('Do',['Write each one by hand','Use one real detail about them','Ask one question only','Read it out loud before you send it']),col('Do not',['Paste the same text to everyone','Send a link in the first message','Send a voice note to a stranger','Say sorry for writing'],'w')),
 note('If you feel shy','Send the first one to the person you like most. The first message is the hardest one.','k'))

page(C,'What to post','Two short posts a week on LinkedIn. That is where new managers already are.',
 table(['Week','Day','First line','What to write'],[
  ['1','Tue','&ldquo;Nobody tells you how lonely the first month as a manager feels.&rdquo;','Your own first month. End with a question.'],
  ['1','Thu','&ldquo;I was promoted over two friends.&rdquo;','What happened, and one thing you would do again.'],
  ['2','Tue','&ldquo;If you answer emails at 11 pm, read this.&rdquo;','Three tasks to hand over first.'],
  ['2','Thu','&ldquo;The hard talk you keep moving to next week.&rdquo;','The first two sentences to say.'],
  ['3','Tue','&ldquo;Your team does not need you to be nice. They need you to be clear.&rdquo;','One example from your job, with no names.'],
  ['3','Thu','&ldquo;How I plan my week in 20 minutes.&rdquo;','Your Friday list, step by step.'],
  ['4','Tue','&ldquo;I am opening three coaching places for new managers.&rdquo;','Who it is for, what they get, how to write to you.'],
  ['4','Thu','&ldquo;You are not bad at this. You are new at this.&rdquo;','A kind post. Invite them to write to you.']],[9,9,42,40]),
 grid(2,card('Your voice','Plain and calm','Short sentences. Real moments. One idea in each post. No big words.'),card('Your time','30 minutes a post','20 to write, 10 to answer people. Then close the app.','w')),
 script('If someone from work asks','&ldquo;I am helping a few new managers in my own time. It is something I care about. Nothing changes here.&rdquo;'),
 note('What counts','Do not count likes. Count the people who write to you. '))

page(C,'Your sales call','30 minutes. You ask, they talk. Keep this page open next to you.',
 table(['Minutes','Step','What to say'],[
  ['0 to 3','Open','&ldquo;Tell me what made you say yes to this call.&rdquo;'],
  ['3 to 12','Listen','&ldquo;What is hardest right now? What does it cost you at home?&rdquo;'],
  ['12 to 16','Look back','&ldquo;What have you tried? What happened?&rdquo;'],
  ['16 to 20','Look ahead','&ldquo;If this was fixed in eight weeks, what would be different?&rdquo;'],
  ['20 to 22','Ask','&ldquo;I think I can help. Want to hear how?&rdquo; Wait for a yes.'],
  ['22 to 26','Explain','Clear, Talk, Hold. Six calls. One sentence for each step.'],
  ['26 to 30','Price','&ldquo;It is $900 for the eight weeks. Would you like to start?&rdquo;']],[16,18,66]),
 grid(3,card('If yes','Send the link now','Stay on the call while they pay. Book call 1 before you hang up.'),card('If not sure','Set a day','&ldquo;Shall we talk on Thursday at 7:30?&rdquo; Put it in both calendars.','w'),card('If no','Thank them','&ldquo;Thank you for being honest.&rdquo; Send the one-page script anyway.')),
 sub('After every call, write down'),
 ul(['Their exact words for the problem','What made them say yes, or no','The day you will write again','One thing to do better next time'],'chk two'),
 note('When you should say no','If they need a lawyer, a doctor or a new job, tell them. Do not sell to someone you cannot help.','k'))

page(D,'Week 1: Decide','Days 1 to 7. You make three choices and stop thinking about them.',
 week('Your person, your offer and your price are written down. Your links work.',[
  ['<b>Mon</b>','Choose your person','Read pages 2 and 3. Then write your list of 20 names from page 9.','45 min'],
  ['<b>Tue</b>','First post','&ldquo;Nobody tells you how lonely the first month as a manager feels.&rdquo;','30 min'],
  ['<b>Wed</b>','Write your offer','Copy the sentence on page 5. Say it out loud ten times. Say it to one friend.','60 min'],
  ['<b>Thu</b>','Second post','&ldquo;I was promoted over two friends.&rdquo; Answer everyone who writes.','45 min'],
  ['<b>Sat</b>','Set your price and links','Booking link, payment link, one simple page. All the words are on page 8.','2 hours']],
  ['You have 20 names on your list','You can say your offer without reading it','A friend tested your booking link','Your payment link works'],
  note('What will try to stop you','You will want to make a logo, or change the niche on Wednesday night. Do not. Done is better than perfect this week.','k')+note('If you only have one hour','Do Saturday&rsquo;s links. Without them nobody can say yes.')))

page(D,'Week 2: Talk','Days 8 to 14. Start honest conversations. Sell nothing yet.',
 week('10 messages sent and 5 real conversations.',[
  ['<b>Mon</b>','Send 5 messages','Use message 1 on page 10. Start with Dana and Marcus.','45 min'],
  ['<b>Tue</b>','Third post','&ldquo;If you answer emails at 11 pm, read this.&rdquo;','30 min'],
  ['<b>Wed</b>','Send 5 more messages','LinkedIn contacts and one person from the group. Use one real detail each time.','60 min'],
  ['<b>Thu</b>','Reply and post','Answer everyone. Then post &ldquo;The hard talk you keep moving to next week.&rdquo;','45 min'],
  ['<b>Sat</b>','Talk and take notes','Two short phone chats with people who answered. Write down their exact words.','2 hours']],
  ['10 people have a message from you','5 people wrote back','You have 10 sentences in their own words','You know who has the problem right now'],
  grid(2,col('Ask this',['What is the worst part of your week?','What have you tried?','What would you want instead?']),col('Do not ask this',['Would you buy this?','How much would you pay?','Do you like my idea?'],'w'))+note('If nobody answers','Look at your first line. If it is about you, change it so it is about them. Then send five new ones.','k')))

page(D,'Week 3: Invite','Days 15 to 21. Invite the right people to a free call.',
 week('5 invitations sent and 3 calls booked.',[
  ['<b>Mon</b>','Choose 5 people','Look at your notes. Who has the problem now, and wants to fix it?','45 min'],
  ['<b>Tue</b>','Fifth post','&ldquo;Your team does not need you to be nice. They need you to be clear.&rdquo;','30 min'],
  ['<b>Wed</b>','Invite them','Send message 3 on page 10. Add your booking link only after they say yes.','60 min'],
  ['<b>Thu</b>','Practice the call','Post &ldquo;How I plan my week in 20 minutes.&rdquo; Then read page 12 out loud twice.','45 min'],
  ['<b>Sat</b>','Hold your first calls','Two calls, 30 minutes each. Leave 15 minutes after each one for notes.','2 hours']],
  ['5 people have an invitation','3 calls are in your calendar','You said your price out loud at least once','You wrote notes after each call'],
  script('The day before each call','&ldquo;Looking forward to tomorrow at 9. Bring one problem from this week. That is all you need.&rdquo;')+note('If your voice shakes on the price','That is normal. Say it anyway, then stop talking. It gets easier by the third call.','k')))

page(D,'Week 4: Close','Days 22 to 30. Hold your calls and ask for the sale.',
 week('Every person on a call hears your offer and your price.',[
  ['<b>Mon</b>','Follow up','Write to everyone from last week&rsquo;s calls. Two days after a call is best.','45 min'],
  ['<b>Tue</b>','Offer post','&ldquo;I am opening three coaching places for new managers.&rdquo;','30 min'],
  ['<b>Wed</b>','Two more calls','Use page 12. Say the offer, say the price, then wait.','60 min'],
  ['<b>Thu</b>','Last post and replies','&ldquo;You are not bad at this. You are new at this.&rdquo; Answer everyone.','45 min'],
  ['<b>Sat</b>','Close and look back','Last calls. Then fill in the numbers below.','2 hours']],
  ['Every call ended with a yes, a no or a day','You followed up with everyone once','Your first client has call 1 booked','You know your numbers'],
  sub('Your numbers after 30 days')+table(['','Messages','Conversations','Calls','Clients'],[['<b>Aim for</b>','10','5','4','1 to 3'],['<b>Yours</b>','','','','']],[20,20,22,18,20])+note('Not there yet?','Look at the first number that is low. Few conversations means the message needs work. Few calls means the invitation. No clients means the call. Fix that one thing and run weeks 2 to 4 again.')))

CSS='''@font-face{font-family:"Plan Sans";src:url(../../public/gravity/fonts/sans.woff2);font-weight:400 700}@font-face{font-family:"Plan Serif";src:url(../../public/gravity/fonts/serif.woff2)}
@page{size:816px 1056px;margin:0}*{box-sizing:border-box;margin:0;padding:0}html{-webkit-print-color-adjust:exact}body{font:400 15.5px/1.42 "Plan Sans";color:#0A0A0A}
.pg{width:816px;height:1056px;overflow:hidden;break-after:page;background:#F8F7F5;display:flex;flex-direction:column;position:relative}.pg:last-child{break-after:auto}
.top{background:var(--c);height:12px;flex:none}.hd,.ft{display:flex;justify-content:space-between;padding:20px 58px 0;font-size:13px;font-weight:600;color:#4A4643;flex:none}.ft{padding:0 58px 24px;font-weight:500}
.bd{flex:1;min-height:0;padding:16px 58px 18px;display:flex;flex-direction:column;gap:11px}.bd>*+*{margin-top:auto}.bd>h2+*{margin-top:0}
h1{font:400 66px/1 "Plan Serif";letter-spacing:-.01em}.lead{font-size:18px;color:#4A4643;margin-top:7px}h2{font:400 29px/1.1 "Plan Serif";margin-bottom:-3px}h3{font:400 28px/1.12 "Plan Serif";margin:3px 0 5px}h4{font-size:15.5px;margin-bottom:6px}
.g{display:grid;gap:12px}.g2{grid-template-columns:1fr 1fr}.g3{grid-template-columns:repeat(3,1fr)}.card{background:#EFECE7;border-radius:10px;padding:14px 17px}.card.w{background:#fff}.card.l{background:#EAF6B5}.card small,.say small,.hero small{font-size:13px;font-weight:600;color:#4A4643}.card p{color:#2B2826}
ul{list-style:none}li{position:relative;padding:2px 0 2px 15px}li:before{content:"";position:absolute;left:0;top:10px;width:6px;height:6px;border-radius:3px;background:#FD7D52}
.chk li{padding-left:27px}.chk li:before{top:4px;width:16px;height:16px;border-radius:4px;background:#fff;border:1.5px solid #0A0A0A}.chk{display:grid;grid-template-columns:1fr 1fr;gap:3px 20px}
table{width:100%;border-collapse:collapse;table-layout:fixed;background:#fff;border-radius:10px;overflow:hidden}th{background:#0A0A0A;color:#fff;font-size:13px;text-align:left;padding:8px 13px}td{padding:8px 13px;border-top:1px solid #DDD8D2;vertical-align:top;line-height:1.36;height:37px}
.note{background:#FFE3D8;border-radius:10px;padding:13px 17px}.note.k{background:#EAF6B5}.note b{display:block}
.quote{border-left:5px solid #FD7D52;padding:2px 0 2px 20px}.quote p{font:400 32px/1.14 "Plan Serif"}.quote small{font-size:13.5px;color:#4A4643}
.say{background:#fff;border:1px solid #DDD8D2;border-radius:10px;padding:12px 17px}.say p{font-size:17px;line-height:1.42;margin-top:2px}
.hero{background:#0A0A0A;color:#fff;border-radius:12px;padding:20px 24px}.hero small{color:#EAF6B5}.hero b{display:block;font:400 46px/1.08 "Plan Serif";margin:3px 0}.hero p{font-size:17px;color:#DDD8D2}
.pains{display:grid;gap:8px}.pains div{display:flex;gap:15px;background:#fff;border-radius:10px;padding:10px 17px}.pains i{font:400 32px/1.1 "Plan Serif";color:#A33A14;width:16px}.pains b{display:block}
.sheet{background:#fff;border:1px solid #DDD8D2;border-radius:10px;padding:18px 24px}.sheet h3{font-size:31px}.sheet p{margin-bottom:8px;font-size:16px}.sheet span{display:inline-block;background:#FD7D52;border-radius:30px;padding:8px 18px;font-weight:700}
.cv{background:#0A0A0A;color:#fff;padding:70px 66px 60px}.cv:before{content:"";position:absolute;right:0;top:0;bottom:0;width:26px;background:#FD7D52}.cv>small{font-size:22px;font-weight:600;color:#EAF6B5}.cv h1{font-size:138px;line-height:.95;margin:auto 0 34px}.cv p{font-size:25px;color:#CFCBC6}.cv u{font:400 60px/1.25 "Plan Serif";text-decoration-color:#FD7D52;text-decoration-thickness:4px;text-underline-offset:12px}.cv div{margin-top:auto;display:flex;justify-content:space-between;align-items:end;font-size:18px;color:#CFCBC6;padding-right:20px}.cv div b{color:#fff;display:block}
'''
c={A:'#FD7D52',B:'#CFE07A',C:'#0A0A0A',D:'#A33A14'}
h='<!doctype html><html lang="en"><meta charset="utf-8"><title>Sample 30-day plan | The5th Global Consulting</title><style>'+CSS+'</style><body><section class="pg cv"><small>The5th Global Consulting</small><h1>Your First 3&nbsp;Clients</h1><p>A 30-day plan, written for</p><u>Emma Carter</u><div><span><b>Prepared by Indrodip Ghosh</b>16 pages. Built from one private call.</span><span>Sample plan</span></div></section>'
for n,(s,t,l,b) in enumerate(P):
    h+='<section class="pg" style="--c:%s"><div class="top"></div><div class="hd"><span>%s</span><span>Emma Carter</span></div><div class="bd"><header><h1>%s</h1><p class="lead">%s</p></header>%s</div><div class="ft"><span>Sample plan. Emma Carter and her details are made up.</span><span>Page %d of 16</span></div></section>'%(c[s],s,t,l,b,n+1)
assert len(P)==16 and '\u2014' not in h
open(H+'/plan.html','w').write(h+'</body></html>')
