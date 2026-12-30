/* Gravity funnel tracking: Meta pixel (Gravity pixel), Meta Conversions API, Google Analytics and the ad source (UTM) of the visit.
   Meta standard events: PageView (every Gravity page), ViewContent (opened the application), CompleteRegistration (finished
   the application), Lead (finished it and qualified), Schedule (booked the call), Contact (clicked an email, phone or WhatsApp
   link, if a page has one). Purchase is sent by the server from the Whop webhook. Custom: VideoPlay, ProofPlay, Qualified, QuizClick.
   Every browser event has an event ID, and the server sends the same event with the same ID, so Meta counts it once.
   The browser pixel never gets names, emails, phones or answers. The server sends email, phone and name to Meta only as
   SHA-256 hashes, for matching. A browser that sends Global Privacy Control gets no Meta tracking, in the browser or from the server. */
(function(w,d){
var PIXEL='1232038699341968',KEYS=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid'];
var off=w.navigator.globalPrivacyControl===true;
var q=new URLSearchParams(location.search),now={},got=false;
KEYS.forEach(function(k){var v=(q.get(k)||'').replace(/[|\r\n]/g,' ').trim().slice(0,150);if(v){now[k]=v;got=true}});
var ad={};try{if(got)sessionStorage.setItem('gravity_ad',JSON.stringify(now));ad=JSON.parse(sessionStorage.getItem('gravity_ad')||'{}')}catch(_){ad=now}
// The click id from the ad, kept whole (the pixel also stores it in the _fbc cookie).
var clk=(q.get('fbclid')||'').trim();try{if(/^[\w-]{10,500}$/.test(clk))sessionStorage.setItem('gravity_fbc','fb.1.'+Date.now()+'.'+clk)}catch(_){}
function id(p){var r='';try{r=crypto.randomUUID()}catch(_){r=Date.now().toString(36)+Math.random().toString(36).slice(2,12)}return p+'.'+r}
function ck(n){var m=d.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):''}
function meta(ids){var c=ck('_fbc');if(!c)try{c=sessionStorage.getItem('gravity_fbc')||''}catch(_){}
 return{fbp:ck('_fbp')||undefined,fbc:c||undefined,url:location.href.slice(0,1000),gpc:off,ids:ids||undefined}}
// Server copy of a browser-only event (PageView, ViewContent, Contact).
function server(n,eid){if(off)return;try{var b=meta();b.name=n;b.id=eid;var s=JSON.stringify(b);
 if(!(navigator.sendBeacon&&navigator.sendBeacon('/api/meta/event',new Blob([s],{type:'application/json'}))))fetch('/api/meta/event',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:s}).catch(function(){})}catch(_){}}
// The pixel sets _fbp a moment after it loads; wait for it (up to 3 seconds) so the server copy can be matched.
function soon(f){var t=0;(function look(){if(ck('_fbp')||++t>10)f();else setTimeout(look,300)})()}
if(!off){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(w,d,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init',PIXEL);var pv=id('pv');fbq('track','PageView',{},{eventID:pv});soon(function(){server('PageView',pv)})}
var STD={PageView:1,ViewContent:1,Lead:1,CompleteRegistration:1,Schedule:1,Contact:1},GA={VideoPlay:'gravity_video_play',Qualified:'gravity_qualified',Lead:'gravity_lead',Schedule:'gravity_booked',ViewContent:'gravity_form_open',CompleteRegistration:'gravity_form_done',Contact:'gravity_contact'};
w.gravity={ad:ad,id:id,meta:meta,
 // once: a key, so the same person is not counted twice in one visit.
 // o.id: the event ID shared with the server; o.params: Meta parameters; o.server: also send the server copy from here.
 event:function(n,once,o){o=o||{};try{if(once){if(sessionStorage.getItem('gravity_'+once))return;sessionStorage.setItem('gravity_'+once,'1')}}catch(_){}
  var eid=o.id||id(n.toLowerCase().slice(0,4));
  try{if(w.fbq)fbq(STD[n]?'track':'trackCustom',n,o.params||{},{eventID:eid})}catch(_){}try{if(w.gtag)gtag('event',GA[n]||n)}catch(_){}
  if(o.server&&STD[n])server(n,eid)}};
// Opening the application form.
if(/^\/gravity\/apply\/?$/.test(location.pathname))w.gravity.event('ViewContent','vc',{params:{content_name:'Gravity application',content_category:'free audit'},server:true});
// A click on an email, phone or WhatsApp link. No Gravity page has one today, so this only fires once one is added.
d.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href^="mailto:"],a[href^="tel:"],a[href*="wa.me/"],a[href*="api.whatsapp.com/"]');if(a)w.gravity.event('Contact',null,{server:true})},true);
// keep the ad source on every link to the form
[].forEach.call(d.querySelectorAll('a[href="/gravity/apply"]'),function(a){if(location.search)a.href='/gravity/apply'+location.search});
})(window,document);
