/* Gravity funnel tracking: Meta pixel (Gravity pixel), Meta Conversions API, Google Analytics and the ad source (UTM) of the visit.
   Meta standard events: PageView (every Gravity page), ViewContent (opened the application), CompleteRegistration and Lead (finished
   the application and qualified; people who did not qualify send nothing, and /gravity/disqualification has no pixel), Schedule (booked the call). Purchase is sent by the server from the Whop
   webhook. Contact is not used: the email links on the Gravity pages are not tracked. Custom: VideoPlay, ProofPlay, Qualified, QuizClick.
   Events go only to the Gravity pixel (trackSingle), even if another pixel is ever loaded on the same page.
   Every browser event has an event ID, and the server sends the same event with the same ID, so Meta counts it once.
   The browser pixel never gets names, emails, phones or answers. The server sends email, phone and name to Meta only as
   SHA-256 hashes, for matching. A browser that sends Global Privacy Control, or a visitor who turned off Marketing in the cookie
   settings, gets no Meta tracking, in the browser or from the server. */
(function(w,d){
var PIXEL='1232038699341968',KEYS=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid'];
// Off for Global Privacy Control, or for a visitor who turned off Marketing in the site's cookie settings.
var off=w.navigator.globalPrivacyControl===true;try{var cc=JSON.parse(localStorage.getItem('the5th_cookie_consent_v1')||'null');if(cc&&cc.categories&&cc.categories.marketing===false)off=true}catch(_){}
var q=new URLSearchParams(location.search),now={},got=false;
KEYS.forEach(function(k){var v=(q.get(k)||'').replace(/[|\r\n]/g,' ').trim().slice(0,150);if(v){now[k]=v;got=true}});
var ad={};try{if(got)sessionStorage.setItem('gravity_ad',JSON.stringify(now));ad=JSON.parse(sessionStorage.getItem('gravity_ad')||'{}')}catch(_){ad=now}
// The click id from the ad, kept whole (the pixel also stores it in the _fbc cookie).
var clk=(q.get('fbclid')||'').trim();try{if(/^[\w-]{10,500}$/.test(clk))sessionStorage.setItem('gravity_fbc','fb.1.'+Date.now()+'.'+clk)}catch(_){}
function id(p){var r='';try{r=crypto.randomUUID()}catch(_){r=Date.now().toString(36)+Math.random().toString(36).slice(2,12)}return p+'.'+r}
function ck(n){var m=d.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):''}
function meta(ids){var c=ck('_fbc');if(!c)try{c=sessionStorage.getItem('gravity_fbc')||''}catch(_){}
 return{fbp:ck('_fbp')||undefined,fbc:c||undefined,url:location.href.slice(0,1000),gpc:off,ids:ids||undefined}}
// Server copy of a browser-only event (PageView, ViewContent).
function server(n,eid){if(off)return;try{var b=meta();b.name=n;b.id=eid;var s=JSON.stringify(b);
 if(!(navigator.sendBeacon&&navigator.sendBeacon('/api/meta/event',new Blob([s],{type:'text/plain'}))))fetch('/api/meta/event',{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain'},body:s}).catch(function(){})}catch(_){}}
// The pixel sets _fbp a moment after it loads; wait for it (up to 3 seconds) so the server copy can be matched.
function soon(f){var t=0;(function look(){if(ck('_fbp')||++t>10)f();else setTimeout(look,300)})()}
if(!off){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(w,d,'script','https://connect.facebook.net/en_US/fbevents.js');
// Off: Meta's automatic click tracking. It would send the text of every answer people tap, their income included.
// disablePushState: one PageView for each page, not a second one when the form changes its own address.
fbq.disablePushState=true;fbq('set','autoConfig',false,PIXEL);fbq('init',PIXEL);var pv=id('pv');fbq('trackSingle',PIXEL,'PageView',{},{eventID:pv});soon(function(){server('PageView',pv)})}
var STD={PageView:1,ViewContent:1,Lead:1,CompleteRegistration:1,Schedule:1},GA={VideoPlay:'gravity_video_play',Qualified:'gravity_qualified',Lead:'gravity_lead',Schedule:'gravity_booked',ViewContent:'gravity_form_open',CompleteRegistration:'gravity_form_done'};
w.gravity={ad:ad,id:id,meta:meta,
 // once: a key, so the same person is not counted twice in one visit.
 // o.id: the event ID shared with the server; o.params: Meta parameters; o.server: also send the server copy from here.
 event:function(n,once,o){o=o||{};try{if(once){if(sessionStorage.getItem('gravity_'+once))return;sessionStorage.setItem('gravity_'+once,'1')}}catch(_){}
  var eid=o.id||id(n.toLowerCase().slice(0,4));
  try{if(w.fbq)fbq(STD[n]?'trackSingle':'trackSingleCustom',PIXEL,n,o.params||{},{eventID:eid})}catch(_){}try{if(w.gtag)gtag('event',GA[n]||n)}catch(_){}
  if(o.server&&STD[n])server(n,eid)}};
// Opening the application form.
if(/^\/gravity\/apply\/?$/.test(location.pathname))w.gravity.event('ViewContent','vc',{params:{content_name:'Gravity application',content_category:'free audit'},server:true});
// keep the ad source on every link to the form
[].forEach.call(d.querySelectorAll('a[href="/gravity/apply"]'),function(a){if(location.search)a.href='/gravity/apply'+location.search});
})(window,document);
