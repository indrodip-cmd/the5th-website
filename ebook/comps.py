import re
from lib import *
import art
from art import icon, landscape

import base64, os
def _b64(f): return 'data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'assets', f), 'rb').read()).decode()
PHOTO = {'Indrodip Ghosh': _b64('indrodip.jpg'), 'Christinee Mathison': _b64('christinee.jpg'),
         'Indrodip Ghosh tall': _b64('indrodip-tall.jpg'), 'Christinee Mathison tall': _b64('christinee-tall.jpg')}
def avatar(name, size=30, ring='#C9FF48'):
    return f'<img src="{PHOTO[name]}" style="width:{size}px;height:{size}px;border-radius:50%;object-fit:cover;border:2px solid {ring};display:block;flex:0 0 auto"/>'

def sq(s):
    """Smart quotes outside of tags."""
    def fix(t):
        t = re.sub(r'(^|[\s(\[—])"', lambda m: m.group(1) + '“', t)
        t = t.replace('"', '”')
        t = re.sub(r"(^|[\s(\[—“])'", lambda m: m.group(1) + '‘', t)
        return t.replace("'", '’')
    return ''.join(p if p.startswith('<') else fix(p) for p in re.split(r'(<[^>]+>)', s))

def P(*xs, cls=''):
    return ''.join(f'<p class="{cls}">{sq(x)}</p>' if cls else f'<p>{sq(x)}</p>' for x in xs)
def LEAD(x): return f'<p class="lead dropcap">{sq(x)}</p>'
def H2(t, n=None): return f'<h2>{"<span class=n>"+str(n)+"</span>" if n else ""}{sq(t)}</h2>'
def H3(t): return f'<h3>{sq(t)}</h3>'
def PULL(t, by=''): return f'<div class="pull">{sq(t)}{"<small>"+sq(by)+"</small>" if by else ""}</div>'
def QUOTE(t, by): return f'<div class="quote">{sq(t)}<b>{sq(by)}</b></div>'
def STORY(tag, *paras, ic='heart'):
    return f'<div class="story"><div class="ic">{icon(ic, 26, "#C9FF48")}</div><div class="tag">{sq(tag)}</div>{P(*paras)}</div>'
QUIZ_URL = 'https://the5thglobal.consulting/quiz'
QUIZ_SHOW = 'the5thglobal.consulting/quiz'
QUIZ_HOOKS = {
 1: ('Your why tells you where you are going.', 'The quiz shows what is standing in the way. Free, about four minutes, and you get a 7-day plan for the one thing holding your income down.'),
 2: ('Check your diagnosis in four minutes.', 'You just mapped where you are. The free Income Blocker Quiz names your single biggest blocker, so you know where to start first.'),
 3: ('Where are you still trading time for money?', 'Take the free quiz and see which blocker is keeping you from building an asset. It takes about four minutes.'),
 4: ('Not sure your message is landing?', 'Find out in four minutes whether audience is your real blocker, or something else entirely. Free, with a 7-day plan.'),
 5: ('Stuck between ideas?', 'The free quiz shows whether the offer, the audience or the follow-through is what is really slowing you down.'),
 6: ('If an offer does not sell, the offer is rarely the cause.', 'Find the real blocker with the free Income Blocker Quiz, then fix the right thing first.'),
 7: ('Posting and getting nothing back?', 'Learn in about four minutes whether content is your blocker or something upstream. Free, no credit card.'),
 8: ('Before you set your launch date,', 'find the one thing most likely to slow it down. The free quiz takes about four minutes and ends with a 7-day plan.'),
 9: ('Mindset blocks are real. So are the others.', 'The free quiz tells you which blocker is actually yours, so your effort goes where it pays back.'),
}
def QUIZ(n):
    if os.environ.get('NOQUIZ'): return ''
    h, t = QUIZ_HOOKS[n]
    return (f'<div class="call quizbox"><div class="t">Free bonus · Income Blocker Quiz</div>'
            f'<p class="qh"><strong>{sq(h)}</strong></p><p>{sq(t)}</p>'
            f'<p class="qurl"><a href="{QUIZ_URL}">{QUIZ_SHOW}</a></p></div>')

def CALL(title, *paras): return f'<div class="call"><div class="t">{sq(title)}</div>{P(*paras)}</div>'
def NOTE(title, *paras): return f'<div class="note"><div class="t">{sq(title)}</div>{P(*paras)}</div>'
def FIG(s, cap=''): return f'<div class="fig">{s}{"<div class=cap>"+sq(cap)+"</div>" if cap else ""}</div>'
def BY(name):
    if name not in PHOTO: return f'<div class="by"><i></i>{name} &nbsp;·&nbsp; Co-Author, The5th Consulting</div>'
    return f'<div class="by" style="gap:10px">{avatar(name, 34, "#9BE02A")}<span>{name} &nbsp;·&nbsp; Co-Author, The5th Consulting</span></div>'
def CHK(items, done=False): return f'<ul class="chk{" done" if done else ""}">' + ''.join(f'<li>{sq(i)}</li>' for i in items) + '</ul>'
def BUL(items): return '<ul class="bul">' + ''.join(f'<li>{sq(i)}</li>' for i in items) + '</ul>'
def LN(n=3): return '<div class="ln"></div>' * n

def WS(title, qs, cls=''):
    """qs: list of (question, lines) or (question, lines, hint)."""
    pen = icon('pen', 16, '#C9FF48', 3)
    out = [f'<div class="ws {cls}"><div class="hd">{pen}{sq(title)}</div>']
    for q in qs:
        question, lines = q[0], q[1]; hint = q[2] if len(q) > 2 else ''
        out.append(f'<div class="q"><b>{sq(question)}</b>{"<span class=hint>"+sq(hint)+"</span>" if hint else ""}{LN(lines)}</div>')
    out.append('</div>'); return ''.join(out)

def NOTES(n):
    import json, os
    h = json.load(open('/tmp/notes.json')).get(str(n), 0) if os.path.exists('/tmp/notes.json') else 0
    if h < 90: return ''
    return (f'<div class="ws" style="margin-top:1.2em"><div class="hd">{icon("pen", 16, "#C9FF48", 3)}Notes and reflections</div>'
            f'<div style="height:{int(h)-34}px;background:repeating-linear-gradient(to bottom,#fff 0,#fff 27px,#BFD3C5 27px,#BFD3C5 28px);padding:0"></div></div>')

def WRITE(label, lines=2): return f'<div class="write"><b>{sq(label)}</b>{LN(lines)}</div>'

_NUM = {'ONE':1,'TWO':2,'THREE':3,'FOUR':4,'FIVE':5,'SIX':6,'SEVEN':7,'EIGHT':8,'NINE':9}
def RECAP(chapter_word, line, rows):
    n = _NUM[chapter_word.split()[-1]]
    rs = ''.join(f'<div style="margin-top:20px"><div style="font:700 9.5pt/1.3 Inter;color:#0C3A28">{sq(l)}</div><div style="border-bottom:1.5px solid #9BC7A9;height:26px"></div></div>' for l in rows)
    nxt = (f'NEXT STOP: {CHAPTERS[n].upper()}' if n < 9 else 'YOU HAVE REACHED THE END OF THE ROAD. NOW BUILD.')
    return f'''<section class="full" style="background:linear-gradient(180deg,#07200F 0%,#0C3A28 55%,#07200F 100%)">
  <div style="position:absolute;left:0;right:0;top:0;padding:64px 56px 0">
    <div style="display:flex;align-items:center;gap:12px;font:800 9pt 'Inter';letter-spacing:.3em;color:#C9FF48">STOP {n} OF 9 <span style="flex:1;height:2px;background:linear-gradient(90deg,#C9FF48,transparent)"></span></div>
    <div style="display:flex;align-items:center;gap:16px;margin-top:18px"><div style="flex:0 0 54px;height:54px;border-radius:50%;background:#C9FF48;display:flex;align-items:center;justify-content:center">{icon('flag', 28, '#0A2A1B')}</div><div><div style="font:900 34px/1 'Inter Display';letter-spacing:-.025em;color:#fff">{chapter_word} COMPLETE.</div><div style="font:600 12pt 'Inter';color:#C9FF48;margin-top:6px">{sq(line)}</div></div></div>
    <div style="margin-top:24px;background:#FFFDF7;border-radius:20px;padding:20px 26px 28px;color:#14201A"><div style="font:800 8pt Inter;letter-spacing:.22em;color:#1B7A52">WRITE IT DOWN BEFORE YOU TURN THE PAGE</div>{rs}</div>
  </div>
  <div style="position:absolute;left:0;right:0;bottom:0">{landscape(min(n+1, 9))}
    <div style="position:absolute;left:40px;right:40px;bottom:30px;text-align:center;font:800 10pt/1.3 'Inter Display';letter-spacing:.06em;color:#0A2A1B;background:#C9FF48;border-radius:14px;padding:11px 16px">{nxt}</div></div>
</section>'''

def STEP(n, title, *paras, why=''):
    return f'<div class="step"><div class="num">{n}</div><div><h4>{sq(title)}</h4>{P(*paras)}{"<p class=why>"+sq(why)+"</p>" if why else ""}</div></div>'

def CARD(ic, title, body, dark=False):
    return f'<div class="card{" dark" if dark else ""}"><div class="ico">{icon(ic, 22, "#C9FF48" if dark else "#1B7A52")}</div><h4>{sq(title)}</h4>{sq(body)}</div>'

def TABLE(head, rows):
    return '<table class="tbl"><tr>' + ''.join(f'<th>{sq(h)}</th>' for h in head) + '</tr>' + ''.join('<tr>' + ''.join(f'<td>{sq(c)}</td>' for c in r) + '</tr>' for r in rows) + '</table>'

def chapter_open(n, word, title, author, quote, qby, promise):
    num = f'{n:02d}'
    t = sq(title)
    size = 50 if len(title) < 22 else (44 if len(title) < 34 else 38)
    return f'''<section class="full" style="background:linear-gradient(180deg,#07200F 0%,#0C3A28 52%,#07200F 100%)"><span style="font-size:1px;color:transparent;position:absolute">@@ch{n}@@</span>
  <div style="position:absolute;left:0;right:0;top:0;padding:54px 56px 0">
    <div style="display:flex;align-items:center;gap:12px;font:800 9pt 'Inter';letter-spacing:.3em;color:#C9FF48">STOP {n} OF 9 <span style="flex:1;height:2px;background:linear-gradient(90deg,#C9FF48,transparent)"></span></div>
    <div style="font:900 150px/.9 'Inter Display';letter-spacing:-.05em;color:transparent;-webkit-text-stroke:3px #C9FF48;margin:14px 0 4px">{num}</div>
    <div style="font:800 9pt 'Inter';letter-spacing:.3em;color:#9BE02A;text-transform:uppercase">{word}</div>
    <div style="font:900 {size}px/1.02 'Inter Display';letter-spacing:-.03em;color:#fff;margin-top:8px;max-width:520px">{t}</div>
    <div style="display:flex;align-items:center;gap:12px;font:600 9.5pt 'Inter';color:#CFE9D6;margin-top:16px">{avatar(author.split(' ·')[0], 44)}<span>{author}</span></div>
    <div style="margin-top:22px;padding:14px 18px;border-left:4px solid #C9FF48;background:rgba(201,255,72,.08);border-radius:0 12px 12px 0;max-width:470px;color:#F2FFD0;font:italic 11pt/1.45 'Bitstream Charter',serif">{sq(quote)}<div style="font:700 8.5pt 'Inter';font-style:normal;color:#C9FF48;margin-top:6px">{sq(qby)}</div></div>
  </div>
  <div style="position:absolute;left:0;right:0;bottom:0">{landscape(n)}
    <div style="position:absolute;left:40px;right:40px;bottom:34px;text-align:center;font:800 11pt/1.3 'Inter Display';color:#0A2A1B;background:#C9FF48;border-radius:14px;padding:11px 16px">{sq(promise)}</div></div>
</section>'''

def chapter_start(n):
    import json, os
    lh = json.load(open('/tmp/lh.json')).get(str(n), 22) if os.path.exists('/tmp/lh.json') else 22
    return f'<div class="flow" style="page:ch{n};break-before:page;--lh:{lh}px">'
def chapter_end(): return '</div>'

def section_page(kicker, title, sub, art_html='', dark=True, tokk=''):
    bg = 'linear-gradient(180deg,#07200F,#0C3A28)' if dark else '#FBF9F2'
    t = f'<span style="font-size:1px;color:transparent;position:absolute">@@{tokk}@@</span>' if tokk else ''
    return f'''<section class="full" style="background:{bg}">{t}
 <div style="position:absolute;left:56px;right:56px;top:96px"><div class="kicker" style="color:#9BE02A">{kicker}</div>
 <div style="font:900 46px/1.04 'Inter Display';letter-spacing:-.03em;color:#fff">{sq(title)}</div>
 <div style="font:500 12pt/1.5 'Bitstream Charter',serif;color:#CFE9D6;margin-top:16px;max-width:460px">{sq(sub)}</div></div>
 <div style="position:absolute;left:0;right:0;bottom:0">{art_html}</div></section>'''
