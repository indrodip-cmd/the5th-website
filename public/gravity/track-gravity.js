/* Gravity funnel tracking: Meta pixel, Google Analytics and the ad source (UTM) of the visit.
   Meta events used by the ads: PageView, VideoPlay, Qualified, Lead, Schedule.
   Names, emails, phones and answers are never sent to Meta or Google. */
(function(w,d){
var PIXEL='1588284333057366',KEYS=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid'];
var off=w.navigator.globalPrivacyControl===true;
if(!off){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(w,d,'script','https://connect.facebook.net/en_US/fbevents.js');
// Off: Meta's automatic click tracking. It would send the text of every answer people tap, their income included.
// disablePushState: one PageView for each page, not a second one when the form changes its own address.
fbq.disablePushState=true;fbq('set','autoConfig',false,PIXEL);fbq('init',PIXEL);fbq('track','PageView')}
var q=new URLSearchParams(location.search),now={},got=false;
KEYS.forEach(function(k){var v=(q.get(k)||'').replace(/[|\r\n]/g,' ').trim().slice(0,150);if(v){now[k]=v;got=true}});
var ad={};try{if(got)sessionStorage.setItem('gravity_ad',JSON.stringify(now));ad=JSON.parse(sessionStorage.getItem('gravity_ad')||'{}')}catch(_){ad=now}
var STD={Lead:1,Schedule:1},GA={VideoPlay:'gravity_video_play',Qualified:'gravity_qualified',Lead:'gravity_lead',Schedule:'gravity_booked'};
w.gravity={ad:ad,
 // once: a key, so the same person is not counted twice in one visit
 event:function(n,once){try{if(once){if(sessionStorage.getItem('gravity_'+once))return;sessionStorage.setItem('gravity_'+once,'1')}}catch(_){}
  try{if(w.fbq)fbq(STD[n]?'track':'trackCustom',n)}catch(_){}try{if(w.gtag)gtag('event',GA[n]||n)}catch(_){}}};
// keep the ad source on every link to the form
[].forEach.call(d.querySelectorAll('a[href="/gravity/apply"]'),function(a){if(location.search)a.href='/gravity/apply'+location.search});
})(window,document);
