# -*- coding: utf-8 -*-
"""Builds the India edition of the sample business audit PDF (A4, rupees, an
Indian law-of-attraction coach as the fictional client) for the /india
audit landing page (served at /documents/sample-audit-report-india.pdf).
Run with: python3 scripts/build-sample-audit-report-india.py
Requires: pip install reportlab (and DejaVu Sans, used only for the rupee sign,
because the built-in Helvetica has no U+20B9 glyph).

Same structure, brand and readable type sizes as the global sample
(scripts/build-sample-audit-report.py); every business detail, price and number
is a made-up Indian example so Indian visitors see their own market: rupees,
lakh formatting, Instagram and WhatsApp led selling, UPI-era price points and
family-decision objections. Nothing here is a real client, benchmark or promise.
"""
from reportlab.lib.pagesizes import A4 as LETTER
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph as _Paragraph, Spacer, Table, TableStyle, PageBreak,
    HRFlowable, Image, ListFlowable, ListItem
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as canvas_module

OUT = "/home/user/the5th-website/public/documents/sample-audit-report-india.pdf"
LOGO = "/home/user/the5th-website/public/images/the5th-logo-colorful.png"

# ── Brand palette ──────────────────────────────────────────────────────────
# DARK/LIME match the live site's actual tokens (app/10k-roadmap/config.ts:
# T.bg / T.accent) exactly, used on dark surfaces (cover, banners, dividers)
# so the document is recognizably the same brand as the page it's linked
# from. On white body pages, lime text would be unreadable (fails contrast),
# so headings there use ACCENT_DEEP, a darker shade in the same yellow-green
# family, and lime itself only appears as a pale background tint or a rule.
DARK = colors.HexColor("#0B0F08")        # near-black, matches site T.bg
LIME = colors.HexColor("#C9FF48")        # exact site accent, dark surfaces only
LIME_TINT = colors.HexColor("#F3FAE0")   # pale lime wash for callout fills on white
ACCENT_DEEP = colors.HexColor("#4B6B10")  # readable-on-white accent, same hue family
INK = colors.HexColor("#17201A")         # near-black body text (not pure black)
MUTED = colors.HexColor("#5B6560")       # muted grey-green for captions
LINE = colors.HexColor("#DDE6D2")        # soft divider rules
WHITE = colors.white

pdfmetrics.registerFont(TTFont("DejaVuSans", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("DejaVuSans-Bold", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))

class Paragraph(_Paragraph):
    """Paragraph that draws the rupee sign (U+20B9) from DejaVu Sans, since the
    built-in Helvetica has no glyph for it. Everything else keeps the brand face."""
    def __init__(self, text, style=None, *a, **k):
        face = "DejaVuSans-Bold" if style is not None and "Bold" in style.fontName else "DejaVuSans"
        super().__init__(text.replace("\u20b9", f'<font name="{face}">\u20b9</font>'), style, *a, **k)

styles = getSampleStyleSheet()

def style(name, **kw):
    parent = kw.pop("parent", styles["Normal"])
    return ParagraphStyle(name, parent=parent, **kw)

# Sizes raised across the board for readability on a phone screen, for an
# audience that skews older, see module docstring.
s_banner = style("banner", fontName="Helvetica-Bold", fontSize=10.5, textColor=WHITE,
                  alignment=TA_CENTER, letterSpacing=1.2, leading=13)
s_eyebrow = style("eyebrow", fontName="Helvetica-Bold", fontSize=11, textColor=LIME,
                   leading=14, letterSpacing=1)
s_h1 = style("h1", fontName="Helvetica-Bold", fontSize=27, textColor=WHITE, leading=31,
             spaceAfter=6)
s_sub = style("sub", fontName="Helvetica", fontSize=12.5, textColor=colors.HexColor("#C8D4C0"),
              leading=18)
s_h2 = style("h2", fontName="Helvetica-Bold", fontSize=16.5, textColor=DARK, leading=20,
             spaceBefore=18, spaceAfter=8)
s_h2num = style("h2num", parent=s_h2, textColor=ACCENT_DEEP)
s_h3 = style("h3", fontName="Helvetica-Bold", fontSize=13, textColor=ACCENT_DEEP, leading=16,
             spaceBefore=10, spaceAfter=5)
s_body = style("body", fontName="Helvetica", fontSize=12.5, textColor=INK, leading=18.5,
               spaceAfter=9, alignment=TA_LEFT)
s_bodyB = style("bodyB", parent=s_body, fontName="Helvetica-Bold")
s_bullet = style("bullet", parent=s_body, leftIndent=4, spaceAfter=7)
s_caption = style("caption", fontName="Helvetica-Oblique", fontSize=10, textColor=MUTED,
                   leading=14)
s_tcell = style("tcell", fontName="Helvetica", fontSize=11, textColor=INK, leading=15)
s_tcellB = style("tcellB", parent=s_tcell, fontName="Helvetica-Bold", textColor=WHITE)
s_footer = style("footer", fontName="Helvetica", fontSize=8.5, textColor=MUTED, leading=11)
s_coverInfoLabel = style("coverInfoLabel", parent=s_tcellB, fontSize=11)
s_coverInfoVal = style("coverInfoVal", parent=s_tcell, fontSize=11)
# Dark-surface variants, the cover page sits on DARK, so headings/bullets
# there need light text; the white-page s_h3/s_bullet (ACCENT_DEEP/INK) would
# be invisible against a near-black background.
s_h3_dark = style("h3dark", parent=s_h3, textColor=LIME)
s_bullet_dark = style("bulletdark", parent=s_bullet, textColor=colors.HexColor("#E7EEDC"))

PAGE_W, PAGE_H = LETTER
MX = 0.62 * inch

def banner_flow(text):
    t = Table([[Paragraph(text, s_banner)]], colWidths=[PAGE_W - 2 * MX])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), DARK),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return t

def rule():
    return HRFlowable(width="100%", thickness=0.7, color=LINE, spaceBefore=3, spaceAfter=12)

def section(number, title):
    return [Paragraph(f'<font color="#4B6B10">{number}</font> &nbsp; {title}', s_h2), rule()]

def bullets(items, dark=False):
    item_style = s_bullet_dark if dark else s_bullet
    bullet_color = LIME if dark else ACCENT_DEEP
    return ListFlowable(
        [ListItem(Paragraph(i, item_style), leftIndent=14, value="•", bulletFontSize=12, bulletColor=bullet_color)
         for i in items],
        bulletType="bullet", start="•", leftIndent=6, spaceBefore=3, spaceAfter=10,
    )

def table(data, col_widths, header=True):
    t = Table(data, colWidths=col_widths, repeatRows=1 if header else 0)
    cmds = [
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 11),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.6, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("ROWBACKGROUNDS", (0, 1 if header else 0), (-1, -1), [WHITE, LIME_TINT]),
    ]
    if header:
        cmds += [
            ("BACKGROUND", (0, 0), (-1, 0), DARK),
            ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ]
    t.setStyle(TableStyle(cmds))
    return t

def callout(title, body_text):
    """Pale-lime highlight box with dark text, the lime brand tie-in on a
    white page, kept to a background fill so contrast never depends on
    colored text."""
    tbl = Table([[Paragraph(title, s_h3)], [Paragraph(body_text, s_body)]],
                colWidths=[PAGE_W - 2 * MX])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LIME_TINT),
        ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor("#B9D98A")),
        ("LEFTPADDING", (0, 0), (-1, -1), 14), ("RIGHTPADDING", (0, 0), (-1, -1), 14),
        ("TOPPADDING", (0, 0), (-1, -1), 10), ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    return tbl

def header_footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(DARK)
    canvas.setLineWidth(2.4)
    canvas.line(MX, PAGE_H - 0.55 * inch, PAGE_W - MX, PAGE_H - 0.55 * inch)
    canvas.setFont("Helvetica-Bold", 9.5)
    canvas.setFillColor(DARK)
    canvas.drawString(MX, PAGE_H - 0.43 * inch, "THE5TH GLOBAL CONSULTING")
    canvas.setFont("Helvetica", 9.5)
    canvas.setFillColor(MUTED)
    canvas.drawRightString(PAGE_W - MX, PAGE_H - 0.43 * inch, "Private 60-Minute Business Audit: Illustrative Sample (India)")
    canvas.setFont("Helvetica", 8.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(MX, 0.42 * inch, "ILLUSTRATIVE SAMPLE: fictional Indian business, amounts in INR, for format and depth only. Not an actual client's audit.")
    canvas.drawRightString(PAGE_W - MX, 0.42 * inch, "Page %d" % canvas.getPageNumber())
    canvas.restoreState()

def cover_page():
    """Dark cover page (the one place lime text is used directly) so the
    document opens with an unmistakable, full-strength brand moment before
    settling into white, high-contrast body pages for the actual reading.

    Built as ONE single-cell table whose cell holds every flowable in a
    list, a table cell can hold a list of stacked flowables fine; what
    does NOT work is one row per flowable (an earlier version of this did
    that and silently dropped/cut content, since large flowables like a
    ListFlowable don't paginate correctly split across their own table
    rows). Single cell, list of children, no surprises. */"""
    cover_pad = 18
    inner_w = PAGE_W - 2 * MX - 2 * cover_pad
    inner = []
    inner.append(Spacer(1, 0.3 * inch))
    inner.append(Image(LOGO, width=1.9 * inch, height=1.9 * inch * (750 / 1920), hAlign="LEFT"))
    inner.append(Spacer(1, 0.4 * inch))
    cover_banner = Table([[Paragraph("ILLUSTRATIVE SAMPLE &nbsp;·&nbsp; NOT AN ACTUAL CLIENT'S AUDIT", s_banner)]], colWidths=[inner_w])
    cover_banner.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#1B2414")),
        ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    inner.append(cover_banner)
    inner.append(Spacer(1, 0.45 * inch))
    inner.append(Paragraph("THE5TH GLOBAL CONSULTING", s_eyebrow))
    inner.append(Paragraph("Private 60-Minute<br/>Business Audit", s_h1))
    inner.append(Paragraph(
        "A complete, personalized breakdown of your business position, offer, ideal buyer, "
        "biggest bottleneck, and a 100-day action plan, delivered inside 48 hours of your call.",
        s_sub))
    inner.append(Spacer(1, 0.3 * inch))

    info = table([
        [Paragraph("Prepared for", s_coverInfoLabel), Paragraph("Ananya Rao · Ananya Rao Manifestation Coaching, Pune", s_coverInfoVal)],
        [Paragraph("Audit type", s_coverInfoLabel), Paragraph("Private 1:1, 60 minutes, conducted personally by Indrodip Ghosh and Manisha Satpute", s_coverInfoVal)],
        [Paragraph("Delivered", s_coverInfoLabel), Paragraph("Written report + recording (if consented) within 48 hours", s_coverInfoVal)],
        [Paragraph("This sample", s_coverInfoLabel), Paragraph("Ananya Rao is a fictional law-of-attraction coach in Pune, with figures in rupees, used to illustrate the real format and depth of your audit.", s_coverInfoVal)],
    ], col_widths=[1.5 * inch, inner_w - 1.5 * inch], header=False)
    info.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), DARK),
        ("TEXTCOLOR", (0, 0), (0, -1), LIME),
        ("GRID", (0, 0), (-1, -1), 0.6, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 9), ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 9), ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
    ]))
    inner.append(info)

    content = Table([[inner]], colWidths=[PAGE_W - 2 * MX])
    content.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), DARK),
        ("LEFTPADDING", (0, 0), (-1, -1), 18), ("RIGHTPADDING", (0, 0), (-1, -1), 18),
        ("TOPPADDING", (0, 0), (-1, -1), 20), ("BOTTOMPADDING", (0, 0), (-1, -1), 20),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    return [content]

def contents_page():
    """What's inside, as its own white page, a long bullet list doesn't fit
    on the single-page dark cover table (a Table cell can't split across
    pages), and white-on-white-page styling reads better anyway than white
    text forced onto a dark card for 12 bullets."""
    flow = [Paragraph("WHAT'S INSIDE THIS AUDIT", s_h2)]
    flow.append(rule())
    flow.append(bullets([
        "<b>Executive Summary</b>: the one-paragraph version of everything below, for a fast first read.",
        "<b>1. Current Business Position</b>: where the revenue, time and attention are actually going today.",
        "<b>2. Offer &amp; Positioning Assessment</b>: why the current offer underperforms, priced and worded as it is.",
        "<b>3. Ideal Customer Analysis</b>: the one buyer profile converting best, and the ones quietly wasting outreach.",
        "<b>4. Biggest Bottleneck</b>: the single constraint to fix before anything else, and the logic behind that call.",
        "<b>5. Recommended Changes</b>: specific, ordered changes to the offer, pricing and outreach, with the reasoning for each.",
        "<b>6. What Changes Once This Is Fixed</b>: a before/after projection, in plain numbers.",
        "<b>7. Your 100-Day Roadmap</b>: a phased plan across Days 1–30, 31–60 and 61–100.",
        "<b>8. AI Implementation Toolkit</b>: ready-to-use ChatGPT/Claude prompts for this exact plan.",
        "<b>9. Business Growth Calculators</b>: your numbers run through the revenue, pricing and client-acquisition models.",
        "<b>Methodology &amp; Who You're Working With</b>: how this diagnosis was built, and by whom.",
        "<b>Before You Book: Questions People Ask</b>: straight answers, no fine print.",
    ]))
    flow.append(Spacer(1, 10))
    flow.append(Paragraph(
        "Your real audit follows this exact structure, built from your actual business (not a template filled "
        "in around a generic framework. This sample uses a fictional law-of-attraction coaching business in Pune "
        "to show you the format and depth before you book.", s_caption))
    return flow

def build():
    doc = SimpleDocTemplate(
        OUT, pagesize=LETTER,
        leftMargin=MX, rightMargin=MX, topMargin=0.78 * inch, bottomMargin=0.68 * inch,
        title="The5th: Sample Business Audit, India (Illustrative)",
        author="The5th Global Consulting",
    )
    W = PAGE_W - 2 * MX
    flow = []
    flow += cover_page()
    flow.append(PageBreak())
    flow += contents_page()
    flow.append(PageBreak())

    # ── Executive Summary ──────────────────────────────────────────────────
    flow += section("", "Executive Summary")
    flow.append(Paragraph(
        "Ananya Rao runs a law-of-attraction and manifestation coaching practice from Pune, now in its second "
        "year. She is busy and visible, with a steady stream of Instagram Reels, WhatsApp referrals and "
        "enquiries, but revenue is unpredictable: it swings between roughly ₹30,000 and ₹1,40,000 from one "
        "month to the next, and about two in three sales conversations end with &ldquo;let me think about it&rdquo; or "
        "&ldquo;I will discuss with my family.&rdquo; After reviewing the business position, the offer, the buyer and the "
        "sales process side by side, the diagnosis is specific: <b>the constraint is offer clarity, not "
        "reach.</b> Ananya already has more conversations than she converts. The fix is not more Reels, it is a "
        "sharper, more specific offer aimed at the buyer who already converts best, plus a follow-up system "
        "for everyone who stalls. The sections that follow show how that conclusion was reached and the "
        "ordered 100-day plan to act on it. Your real audit reaches its conclusion the same way: from your "
        "actual numbers, not a generic framework with your name typed into it.", s_body))
    flow.append(table([
        [Paragraph("Snapshot", s_tcellB), Paragraph("Now", s_tcellB), Paragraph("90 Days From Now (Projected)", s_tcellB)],
        [Paragraph("Monthly revenue", s_tcell), Paragraph("₹68,000 average, swings ₹30,000 to ₹1,40,000", s_tcell), Paragraph("₹1,10,000 to ₹1,30,000, steadier", s_tcell)],
        [Paragraph("Close rate", s_tcell), Paragraph("~35%", s_tcell), Paragraph("~50% with follow-up in place", s_tcell)],
        [Paragraph("Price per package", s_tcell), Paragraph("₹12,000 flat (4 sessions)", s_tcell), Paragraph("₹13,500 to ₹14,500, with a ₹999 to ₹1,499 entry session", s_tcell)],
        [Paragraph("Lead source", s_tcell), Paragraph("50% Instagram, 35% WhatsApp referral, 15% free webinars", s_tcell), Paragraph("Weekly direct conversations plus a tracked referral loop", s_tcell)],
    ], col_widths=[1.6 * inch, 2.1 * inch, W - 3.7 * inch]))
    flow.append(Spacer(1, 2))
    flow.append(Paragraph(
        "These are illustrative projections built into this sample to show the format, not a promise about your "
        "numbers. Section 6 explains exactly how a projection like this gets built from your real figures. "
        "All amounts are in Indian rupees and include any applicable GST.", s_caption))

    flow.append(PageBreak())

    # ── 1. Current Business Position ──
    flow += section("1", "Current Business Position")
    flow.append(Paragraph(
        "Ananya runs a 1:1 manifestation-coaching practice from Pune, in its second year, averaging "
        "<b>₹68,000 a month</b> from a mix of Instagram (50%), WhatsApp referrals from past clients (35%) and "
        "occasional free Zoom webinars (15%). Her one core package is a flat <b>₹12,000 for four 1:1 "
        "sessions</b>. There is no entry-level offer and no recurring option, and roughly <b>65% of sales "
        "conversations end with &ldquo;let me think about it&rdquo; or &ldquo;let me speak to my husband/family first.&rdquo;</b> "
        "She spends about 10 hours a week creating Reels and stories and about one hour following up with "
        "people who said &ldquo;maybe.&rdquo; None of this is unusual for a coach at this stage: there is enough activity "
        "to look busy, and not enough structure to turn that activity into predictable income.", s_body))
    flow.append(Paragraph(
        "The monthly swing is the clearest symptom. A business that earns ₹30,000 one month and ₹1,40,000 the "
        "next is not really growing or shrinking, it is reacting to whichever Reel went wide or whichever "
        "client happened to refer a friend that month. Fixing the swing matters more than raising the ceiling, "
        "because a predictable ₹1,00,000 a month is a more buildable business than a range that looks bigger on "
        "a good month. This is a realistic but fictional starting point, used to show the structure and "
        "depth of your real audit.", s_body))
    flow.append(table([
        [Paragraph("Metric", s_tcellB), Paragraph("Current", s_tcellB), Paragraph("What it signals", s_tcellB)],
        [Paragraph("Monthly revenue", s_tcell), Paragraph("₹68,000 average", s_tcell), Paragraph("Inconsistent, swings 2 to 4x month to month", s_tcell)],
        [Paragraph("Price per package", s_tcell), Paragraph("₹12,000 flat", s_tcell), Paragraph("No entry point, no stronger tier above it", s_tcell)],
        [Paragraph("Close rate", s_tcell), Paragraph("~35%", s_tcell), Paragraph("65% stall on &ldquo;let me think&rdquo; or &ldquo;I will ask my family&rdquo;", s_tcell)],
        [Paragraph("Lead source mix", s_tcell), Paragraph("50% Instagram / 35% referral / 15% webinar", s_tcell), Paragraph("Attention-led, no owned follow-up channel", s_tcell)],
        [Paragraph("Hours a week on growth", s_tcell), Paragraph("~11 hrs", s_tcell), Paragraph("10 on content, about 1 on follow-up", s_tcell)],
    ], col_widths=[1.8 * inch, 1.9 * inch, W - 3.7 * inch]))

    flow.append(PageBreak())

    # ── 2. Offer & Positioning Assessment ──
    flow += section("2", "Offer &amp; Positioning Assessment")
    flow.append(Paragraph(
        "The core problem is not the price and not the quality of the sessions. It is that the offer is "
        "described by <b>feeling</b> (&ldquo;manifest your dream life&rdquo;) rather than by <b>mechanism</b> (what "
        "specifically happens, for whom, by when). In a market where thousands of Indian coaches post the "
        "same affirmations, vision-board Reels and gratitude routines, a feeling-only offer is "
        "indistinguishable from the next profile a prospect scrolls to. When everything sounds the same, the "
        "only thing left to compare is price, which is exactly why price and &ldquo;I need to think&rdquo; show up at all.",
        s_body))
    flow.append(Paragraph(
        "Four specific gaps appear once the offer is examined closely. First, there is no lower-priced entry "
        "point, so a woman who is curious but not ready to commit ₹12,000 has nothing to say yes to. Second, "
        "there is no proof asset (no named client, no specific before and after) in the first message a "
        "prospect sees, so the claims read as inspiration rather than evidence. Third, positioning competes on "
        "warmth and positivity, which every competitor also offers, instead of a specific, believable result "
        "that a person can picture. Fourth, nothing in the sales process creates a natural decision date, so "
        "&ldquo;let me think about it&rdquo; simply drifts, and the family-approval step has no support: there is nothing "
        "short and clear that the prospect can show a spouse or parent.", s_body))
    flow.append(callout(
        "What a stronger offer statement looks like",
        "Weak: &ldquo;I help you manifest your dream life with the law of attraction.&rdquo;<br/>"
        "Stronger: &ldquo;I help women restarting work after a career break replace vague affirmations with a "
        "21-day money-mindset and action routine, so they send their first paid-client proposals within a "
        "month.&rdquo; Same coach, same methods, one sentence a stranger understands immediately, naming who it "
        "is for, what changes and by when. The mindset practice stays, and it is tied to a visible action."))

    flow.append(PageBreak())

    # ── 3. Ideal Customer Analysis ──
    flow += section("3", "Ideal Customer Analysis")
    flow.append(Paragraph(
        "Every past client was pulled apart by outcome: who became a fast, committed buyer, and who drifted "
        "into a &ldquo;maybe&rdquo; that never closed. The highest-converting clients share one specific trait: a "
        "<b>life or career transition in the last 90 days</b> (restarting work after a break, switching jobs, "
        "starting a side business) combined with a concrete money goal, for example a first ₹50,000 side-income "
        "month. Most are women aged 28 to 40 in Pune, Bengaluru, Mumbai, Hyderabad and the Delhi NCR. The "
        "broader group, followers who love positive-thinking content and want &ldquo;a better mindset&rdquo; in general, "
        "is where almost all the stalled conversations come from.", s_body))
    flow.append(Paragraph(
        "This matters more than it first appears. Narrowing the message to the deadline-driven buyer instead of "
        "&ldquo;anyone who wants positivity&rdquo; is the single highest-leverage change available, ahead of any pricing or "
        "content change. A woman who has just restarted her career is not comparison-shopping the way a "
        "casual follower is. She is trying to solve a time-boxed problem, which is exactly the buyer who "
        "decides on a clear offer instead of negotiating a vague one down.", s_body))
    flow.append(table([
        [Paragraph("Signal", s_tcellB), Paragraph("Best-fit buyer", s_tcellB), Paragraph("Lowest-converting &ldquo;maybe&rdquo;", s_tcellB)],
        [Paragraph("Life stage", s_tcell), Paragraph("Career restart, job switch or new side business in the last 90 days", s_tcell), Paragraph("No change underway, browsing &ldquo;someday&rdquo;", s_tcell)],
        [Paragraph("Where she is", s_tcell), Paragraph("Metro and tier-1 cities: Pune, Bengaluru, Mumbai, Hyderabad, NCR", s_tcell), Paragraph("Follows many coaches, buys from none", s_tcell)],
        [Paragraph("Stated problem", s_tcell), Paragraph("&ldquo;I want my first ₹50,000 month, but I keep doubting myself&rdquo;", s_tcell), Paragraph("&ldquo;I want to feel more positive generally&rdquo;", s_tcell)],
        [Paragraph("Buying urgency", s_tcell), Paragraph("A target date: the next 21 to 30 days", s_tcell), Paragraph("No date, wants to see more free content first", s_tcell)],
        [Paragraph("Decision style", s_tcell), Paragraph("Decides herself, may inform family", s_tcell), Paragraph("Needs family approval and has nothing to show them", s_tcell)],
    ], col_widths=[1.3 * inch, 2.4 * inch, W - 3.7 * inch]))
    flow.append(Spacer(1, 4))
    flow.append(Paragraph(
        "Your real audit identifies this same pattern from your actual client history: who bought fast, who "
        "stalled and what they had in common, not a guess at your ideal customer from a worksheet.", s_caption))

    flow.append(PageBreak())

    # ── 4. Biggest Bottleneck ──
    flow += section("4", "Biggest Bottleneck")
    flow.append(Paragraph(
        "<b>Offer clarity, not reach, is the constraint to fix first.</b> Ananya already has enough "
        "conversations every month. The problem is that too few of them convert, because the offer does not "
        "name a specific before and after, and nothing supports the &ldquo;I need to think&rdquo; moment. Posting more "
        "Reels or running more webinars before fixing the offer would not solve anything. It would simply "
        "produce more &ldquo;let me think about it&rdquo; conversations at a larger scale, with more hours of unpaid work.",
        s_body))
    flow.append(Paragraph(
        "This conclusion comes from scoring all five growth levers side by side rather than reacting to the "
        "loudest symptom. Inconsistent income makes it easy to assume the answer is &ldquo;more followers,&rdquo; but the "
        "Leads row below is already adequate. The real weak points are the offer itself and what happens after "
        "a prospect says &ldquo;maybe.&rdquo; That is the discipline your real audit applies to your business: not fixing "
        "the first thing that looks broken, but the thing that is actually limiting growth.", s_body))
    flow.append(table([
        [Paragraph("Growth lever", s_tcellB), Paragraph("Health", s_tcellB), Paragraph("Why", s_tcellB)],
        [Paragraph("Positioning", s_tcell), Paragraph("Weak", s_tcell), Paragraph("Competes on positivity, not a believable result", s_tcell)],
        [Paragraph("Offer", s_tcell), Paragraph("Weakest, fix first", s_tcell), Paragraph("No specific before and after, no entry price point", s_tcell)],
        [Paragraph("Leads", s_tcell), Paragraph("Adequate", s_tcell), Paragraph("Enough Instagram and WhatsApp enquiries already arrive each month", s_tcell)],
        [Paragraph("Sales process", s_tcell), Paragraph("Weak", s_tcell), Paragraph("No decision date; family-approval stalls become silent no's", s_tcell)],
        [Paragraph("Conversion / follow-up", s_tcell), Paragraph("Weak", s_tcell), Paragraph("Past &ldquo;maybes&rdquo; are never messaged again", s_tcell)],
    ], col_widths=[1.6 * inch, 1.6 * inch, W - 3.2 * inch]))

    flow.append(PageBreak())

    # ── 5. Recommended Changes ──
    flow += section("5", "Recommended Changes")
    flow.append(Paragraph(
        "Each change below is ordered. Earlier changes make the later ones work better, so the sequence "
        "matters as much as the list itself.", s_body))
    flow.append(Paragraph("<b>1. Rename the core offer around one specific transition.</b>", s_bodyB))
    flow.append(Paragraph(
        "Move from general manifestation language to naming the exact transition being solved (a career "
        "restart, the first 21 days). This makes the offer instantly recognisable to the right buyer and "
        "invisible noise to everyone else, which is the goal, since the wrong buyer was never going to "
        "convert.", s_body))
    flow.append(Paragraph("<b>2. Add a ₹999 to ₹1,499 &ldquo;Clarity Session&rdquo; as the first purchase.</b>", s_bodyB))
    flow.append(Paragraph(
        "A 45-minute 1:1 session priced like a small UPI payment gives the curious-but-not-ready buyer a "
        "real next step instead of a yes or no on ₹12,000. It proves the value before the bigger ask, and "
        "many of today's lost conversations are lost exactly here.", s_body))
    flow.append(Paragraph("<b>3. Point outreach at the highest-converting signal.</b>", s_bodyB))
    flow.append(Paragraph(
        "Shift part of the weekly effort from broad Reels to direct, respectful conversations with women who "
        "have just announced a career restart, a job switch or a new side business on LinkedIn or Instagram. "
        "This is a targeting change, not a volume change: the same hours, aimed at a buyer already proven to "
        "convert.", s_body))
    flow.append(Paragraph("<b>4. Put one proof story where the prospect first looks.</b>", s_bodyB))
    flow.append(Paragraph(
        "One named, numbered client result placed in the pinned post, the bio link and the first WhatsApp "
        "reply. It is the fastest trust-building change available, and it costs nothing to add once it exists.",
        s_body))
    flow.append(Paragraph("<b>5. Build a five-touch WhatsApp follow-up, with a one-page summary for the family.</b>", s_bodyB))
    flow.append(Paragraph(
        "A short sequence over three weeks reopens every &ldquo;let me think about it.&rdquo; One message includes a "
        "single clear page (what is included, the date it starts, the price) that the prospect can simply "
        "show a spouse or parent. That removes the most common unspoken objection without any pressure.",
        s_body))

    flow.append(PageBreak())

    # ── 6. What Changes Once This Is Fixed ──
    flow += section("6", "What Changes Once This Is Fixed")
    flow.append(Paragraph(
        "It is fair to ask whether the numbers actually move, or whether this is advice that merely sounds "
        "sensible. Here is the arithmetic behind the Executive Summary's projection, using Ananya's own "
        "numbers instead of a generic growth percentage.", s_body))
    flow.append(table([
        [Paragraph("Lever", s_tcellB), Paragraph("Before", s_tcellB), Paragraph("After", s_tcellB), Paragraph("Effect", s_tcellB)],
        [Paragraph("Close rate", s_tcell), Paragraph("~35%", s_tcell), Paragraph("~50% (est.)", s_tcell), Paragraph("Same conversations, more become clients", s_tcell)],
        [Paragraph("Price per package", s_tcell), Paragraph("₹12,000", s_tcell), Paragraph("₹13,500 to ₹14,500", s_tcell), Paragraph("More revenue per client, same delivery effort", s_tcell)],
        [Paragraph("Stalled &ldquo;maybes&rdquo;", s_tcell), Paragraph("Lost, no follow-up", s_tcell), Paragraph("Re-opened by a 5-touch sequence", s_tcell), Paragraph("Revenue recovered from work already done", s_tcell)],
        [Paragraph("Monthly swing", s_tcell), Paragraph("2 to 4x month to month", s_tcell), Paragraph("Narrower, more predictable", s_tcell), Paragraph("Easier to plan, to spend and to reinvest", s_tcell)],
    ], col_widths=[1.3 * inch, 1.15 * inch, 1.5 * inch, W - 3.95 * inch]))
    flow.append(Spacer(1, 4))
    flow.append(callout(
        "Why this is a projection, not a promise",
        "This table shows the logic, not a guarantee: a higher close rate and a modest price change compound "
        "into materially more revenue from the same number of conversations, which is why fixing the offer "
        "outranks adding reach. Your real audit builds this same table from your actual numbers, and is "
        "explicit everywhere that outcomes depend on your market, your delivery and your follow-through."))

    flow.append(PageBreak())

    # ── 7. 100-Day Roadmap ──
    flow += section("7", "Your 100-Day Roadmap")
    flow.append(Paragraph(
        "Your real roadmap is phased the same way: a focused first 30 days that fixes the offer itself, a "
        "middle phase that builds the systems around it, and a final phase that compounds what is already "
        "proven to work. Below is the illustrative shape of that plan.", s_body))

    flow.append(Paragraph("Phase 1, Days 1&ndash;30: Fix the Offer", s_h3))
    flow.append(Paragraph(
        "Nothing else works until the offer itself is specific. The first 30 days are deliberately narrow: "
        "rewrite the offer, build the entry session and start pointing outreach at the buyer who already "
        "converts best.", s_body))
    flow.append(table([
        [Paragraph("Week", s_tcellB), Paragraph("Focus", s_tcellB), Paragraph("Outcome", s_tcellB)],
        [Paragraph("1", s_tcell), Paragraph("Rewrite the core offer and one-line positioning", s_tcell), Paragraph("A message a stranger understands in one read", s_tcell)],
        [Paragraph("2", s_tcell), Paragraph("Build the ₹999 to ₹1,499 Clarity Session and its booking link", s_tcell), Paragraph("A lower-risk first purchase for new buyers", s_tcell)],
        [Paragraph("3&ndash;4", s_tcell), Paragraph("20 direct conversations a week with women in a career transition", s_tcell), Paragraph("A repeatable, trackable lead source", s_tcell)],
    ], col_widths=[0.9 * inch, 2.9 * inch, W - 3.8 * inch]))

    flow.append(Paragraph("Phase 2, Days 31&ndash;60: Build the Follow-up Engine", s_h3))
    flow.append(Paragraph(
        "With a sharper offer live, the second phase stops income leaking out of stalled conversations and "
        "starts building the proof that makes the next sale easier than the last.", s_body))
    flow.append(table([
        [Paragraph("Week", s_tcellB), Paragraph("Focus", s_tcellB), Paragraph("Outcome", s_tcellB)],
        [Paragraph("5&ndash;6", s_tcell), Paragraph("Build the 5-touch WhatsApp sequence and the one-page family summary", s_tcell), Paragraph("Stalled conversations get reopened, not lost", s_tcell)],
        [Paragraph("7", s_tcell), Paragraph("Add one named, numbered proof story to the pinned post and bio link", s_tcell), Paragraph("Doubts drop before they are raised", s_tcell)],
        [Paragraph("8", s_tcell), Paragraph("Introduce a fixed start date (the 1st of every month) to each offer", s_tcell), Paragraph("&ldquo;Let me think about it&rdquo; gets a natural decision point", s_tcell)],
    ], col_widths=[0.9 * inch, 2.9 * inch, W - 3.8 * inch]))

    flow.append(Paragraph("Phase 3, Days 61&ndash;100: Scale What's Working", s_h3))
    flow.append(Paragraph(
        "By the final phase, the offer and the follow-up system are proven on real conversations. This phase "
        "is about volume and pricing, not more experiments: doing more of what already works.", s_body))
    flow.append(table([
        [Paragraph("Week", s_tcellB), Paragraph("Focus", s_tcellB), Paragraph("Outcome", s_tcellB)],
        [Paragraph("9&ndash;12", s_tcell), Paragraph("Double direct conversations on the best-converting buyer signal", s_tcell), Paragraph("Pipeline grows from a channel already proven to work", s_tcell)],
        [Paragraph("13&ndash;14", s_tcell), Paragraph("Test a 10 to 15% price increase on the core package (₹1,200 to ₹1,800)", s_tcell), Paragraph("Revenue per client rises without losing close rate", s_tcell)],
        [Paragraph("15", s_tcell), Paragraph("Review all 100 days of numbers and set the next quarter's target", s_tcell), Paragraph("A clear, numbers-based plan for what is next", s_tcell)],
    ], col_widths=[0.9 * inch, 2.9 * inch, W - 3.8 * inch]))
    flow.append(Spacer(1, 4))
    flow.append(Paragraph(
        "Your real 100-day roadmap is built the same way, from your actual numbers, offer and market, not a "
        "generic template with your name on it.", s_caption))

    flow.append(PageBreak())

    # ── 8. AI Implementation Toolkit ──
    flow += section("8", "AI Implementation Toolkit")
    flow.append(Paragraph(
        "Every audit includes ready-to-use ChatGPT and Claude prompts built around your specific plan, not "
        "generic marketing prompts copied from a blog post. Five examples from Ananya's toolkit:", s_body))

    def prompt_box(title, body_text):
        tbl = Table([[Paragraph(title, s_h3)], [Paragraph(body_text, s_tcell)]], colWidths=[W])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), LIME_TINT),
            ("BOX", (0, 0), (-1, -1), 0.7, colors.HexColor("#B9D98A")),
            ("LEFTPADDING", (0, 0), (-1, -1), 12), ("RIGHTPADDING", (0, 0), (-1, -1), 12),
            ("TOPPADDING", (0, 0), (-1, -1), 9), ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ]))
        return tbl

    flow.append(prompt_box(
        "Prompt 1, Rewrite the core offer",
        "&ldquo;I am a law-of-attraction and manifestation coach in Pune. My offer is described as &lsquo;manifest your "
        "dream life&rsquo; and costs ₹12,000 for four 1:1 sessions. My best clients are women aged 28 to 40 who "
        "restarted work after a career break within the last 90 days and want their first ₹50,000 side-income "
        "month. Rewrite my offer as one sentence naming the specific before and after for this exact buyer, in "
        "simple English, with no generic positivity language and no promise of income.&rdquo;"))
    flow.append(Spacer(1, 8))
    flow.append(prompt_box(
        "Prompt 2, Build the WhatsApp follow-up sequence",
        "&ldquo;Write a 5-message WhatsApp follow-up for a prospect who said &lsquo;let me think about it&rsquo; or &lsquo;I will "
        "discuss with my family&rsquo; after a ₹12,000 coaching offer. Message 1 goes out the same day; messages 2 "
        "to 5 are spaced over 3 weeks. Each adds one new piece of value or proof, never just &lsquo;checking in,&rsquo; "
        "and one message includes a simple one-page summary she can show her family. Keep a warm, respectful "
        "tone.&rdquo;"))
    flow.append(Spacer(1, 8))
    flow.append(prompt_box(
        "Prompt 3, Draft the outreach message",
        "&ldquo;Write a short, non-salesy LinkedIn or Instagram message to a woman who just announced she is "
        "restarting her career after a break. Mention the specific challenge of rebuilding confidence and "
        "income at the same time. End with one low-pressure question, not a pitch.&rdquo;"))
    flow.append(Spacer(1, 8))
    flow.append(prompt_box(
        "Prompt 4, Build the proof asset",
        "&ldquo;Here is a client result: [describe the result]. Turn it into a two-sentence proof story for my "
        "pinned post, specific enough to be believable and short enough to read in five seconds, with no "
        "vague words like &lsquo;transformative&rsquo; or &lsquo;life-changing,&rsquo; and no income promises.&rdquo;"))
    flow.append(Spacer(1, 8))
    flow.append(prompt_box(
        "Prompt 5, Design the entry offer",
        "&ldquo;I want to create a ₹999 to ₹1,499 Clarity Session as a lower-risk first purchase before my "
        "₹12,000 package. Propose three structures for a 45-minute session (what is covered, what she leaves "
        "with) that make the next step to the full package feel natural, not like a separate sale.&rdquo;"))
    flow.append(Spacer(1, 10))
    flow.append(Paragraph(
        "Your real toolkit includes the exact prompts for your plan's recommended changes: pricing, outreach, "
        "content and follow-up, not these illustrative examples.", s_caption))

    flow.append(PageBreak())

    # ── 9. Business Growth Calculators ──
    flow += section("9", "Business Growth Calculators &mdash; Sample Output")
    flow.append(Paragraph(
        "Your audit includes access to three interactive calculators on the audit page itself, which you can "
        "re-run any time with your own numbers. Run with Ananya's numbers, here is what they surface:", s_body))

    flow.append(Paragraph("Revenue Goal Calculator", s_h3))
    flow.append(Paragraph(
        "Shows the gap between the current monthly number and a stated goal, and how a modest price change "
        "shrinks the number of clients needed to close it.", s_body))
    flow.append(table([
        [Paragraph("Input", s_tcellB), Paragraph("Value", s_tcellB), Paragraph("Output", s_tcellB)],
        [Paragraph("Monthly revenue goal", s_tcell), Paragraph("₹1,50,000", s_tcell), Paragraph("Gap to close: ₹82,000 a month", s_tcell)],
        [Paragraph("Price per package", s_tcell), Paragraph("₹12,000", s_tcell), Paragraph("Needs ~12.5 clients a month at the current price", s_tcell)],
        [Paragraph("At recommended +15% price", s_tcell), Paragraph("₹13,800", s_tcell), Paragraph("Needs ~10.9 clients a month, about 2 fewer sales", s_tcell)],
    ], col_widths=[2.0 * inch, 1.2 * inch, W - 3.2 * inch]))

    flow.append(Paragraph("Offer Pricing Calculator", s_h3))
    flow.append(Paragraph(
        "Compares the current price against the category range, and recommends both an entry offer and a "
        "revised core price.", s_body))
    flow.append(table([
        [Paragraph("Input", s_tcellB), Paragraph("Value", s_tcellB), Paragraph("Output", s_tcellB)],
        [Paragraph("Current price", s_tcell), Paragraph("₹12,000", s_tcell), Paragraph("Room to rise once the offer is repositioned", s_tcell)],
        [Paragraph("Recommended entry offer", s_tcell), Paragraph("₹999 to ₹1,499", s_tcell), Paragraph("Lowers first-purchase risk, lifts close rate on cold leads", s_tcell)],
        [Paragraph("Recommended core price", s_tcell), Paragraph("₹13,500 to ₹14,500", s_tcell), Paragraph("Supported by a specific offer and one proof story", s_tcell)],
    ], col_widths=[2.0 * inch, 1.2 * inch, W - 3.2 * inch]))

    flow.append(Paragraph("Client Acquisition Calculator", s_h3))
    flow.append(Paragraph(
        "Translates a higher close rate into fewer conversations needed per month for the same number of "
        "clients, and checks that against the outreach plan in Section 7.", s_body))
    flow.append(table([
        [Paragraph("Input", s_tcellB), Paragraph("Value", s_tcellB), Paragraph("Output", s_tcellB)],
        [Paragraph("Current close rate", s_tcell), Paragraph("~35%", s_tcell), Paragraph("~36 conversations a month needed for 12.5 clients", s_tcell)],
        [Paragraph("Close rate with follow-up sequence", s_tcell), Paragraph("~50% (est.)", s_tcell), Paragraph("Same client target from ~25 conversations a month", s_tcell)],
        [Paragraph("Outreach needed per week", s_tcell), Paragraph("20 targeted conversations", s_tcell), Paragraph("Matches the 100-day roadmap's Phase 1 target", s_tcell)],
    ], col_widths=[2.0 * inch, 1.2 * inch, W - 3.2 * inch]))
    flow.append(Spacer(1, 10))
    flow.append(Paragraph(
        "These calculators run live on your audit's numbers, not estimates typed in after the call. You can "
        "adjust any input yourself and watch the whole chain move.", s_caption))

    flow.append(PageBreak())

    # ── Methodology & Who You're Working With ──
    flow += section("", "Methodology &amp; Who You're Working With")
    flow.append(Paragraph(
        "This diagnosis did not come from a template with blanks filled in. It followed the same four-step "
        "process your real audit follows: review the actual numbers (not impressions), identify the pattern "
        "across past client outcomes (who converted fast, who stalled and why), score every growth lever side "
        "by side so the real constraint is found rather than the loudest symptom, and build an ordered plan "
        "where each step makes the next one work better.", s_body))
    flow.append(Paragraph(
        "Your audit is conducted personally, 1-on-1, by founder Indrodip Ghosh and director Manisha Satpute, "
        "together on your call, never handed to a sales representative or a junior coach. Indrodip is a "
        "consumer psychologist (University of California, Berkeley) and the founder of The5th Global "
        "Consulting, which has worked with 76 coaches and consultants across 12 nations. Manisha is a business "
        "consultant who has contributed to generating over $10M in sales across multiple businesses, spanning coaching, consulting and retail. "
        "Working from India, outside the US coaching bubble, means the diagnosis you receive is not the same "
        "recycled playbook you may have already bought elsewhere.", s_body))
    flow.append(callout(
        "Why this matters for your audit",
        "A diagnosis is only as trustworthy as the process behind it. Knowing the method, and knowing that "
        "real people with real credentials are personally behind your specific numbers, not an automated "
        "report, is part of what your ₹199 pays for."))

    flow.append(PageBreak())

    # ── Before You Book: Questions People Ask ──
    flow += section("", "Before You Book: Questions People Ask")
    faqs = [
        ("Is the ₹199 really refundable?",
         "Yes. If you attend the call and feel it did not give you real clarity or a usable next step, tell us "
         "within 7 days for a full refund. You keep the written plan either way. If you book a programme within "
         "14 days, the ₹199 is credited toward it."),
        ("Do I have to be on camera?",
         "No. Camera is optional, and audio-only is completely fine. If you would prefer not to get on a call at "
         "all, tell us and we will run it as a written-only audit instead, for the same price."),
        ("What happens to my information?",
         "Your answers and the call are used only to build your audit and, if you consent, to provide you the "
         "recording. Nothing is shared or sold. See the Privacy Policy on the website for the full detail."),
        ("How personalised is my actual audit, really?",
         "Every part of this sample (business position, offer assessment, buyer analysis, bottleneck and "
         "roadmap) is rebuilt from scratch from your real answers and your real numbers, in rupees. Nothing "
         "here is copy-pasted into your report."),
        ("I am a mindset, wellness or spiritual coach. Is this for me?",
         "Yes. This sample uses a law-of-attraction coach because it is a common Indian coaching niche, but the "
         "audit works the same way for any expert who sells their knowledge: it looks at your offer, your "
         "buyer and your follow-up. It does not judge your method, and it makes no income promises."),
        ("What if I'm not sure I'm ready to be coached?",
         "The audit itself is not a pitch for further coaching. It is a diagnosis you can act on alone if you "
         "choose to. Some people find that enough; others ask what working together further could look like. "
         "Either way, the plan is yours to keep."),
    ]
    for q, a in faqs:
        flow.append(Paragraph(q, s_h3))
        flow.append(Paragraph(a, s_body))

    flow.append(Spacer(1, 14))
    flow.append(rule())
    flow.append(Paragraph(
        "This is an illustrative sample built to show the format and depth of a real audit. It uses a fictional "
        "Indian business (Ananya Rao / Ananya Rao Manifestation Coaching, Pune) and is not the record of any "
        "actual client. All figures are made up for illustration, shown in Indian rupees, and are not "
        "benchmarks. It makes no guarantee of income or results; individual outcomes depend on your own offer, "
        "market and effort. &copy; The5th Global Consulting.", s_caption))

    doc.build(flow, onFirstPage=header_footer, onLaterPages=header_footer)
    print("Wrote", OUT)

if __name__ == "__main__":
    build()
