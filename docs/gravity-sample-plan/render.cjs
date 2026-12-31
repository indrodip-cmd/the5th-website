// Turns plan.html into the PDF and the page pictures used on /gravity. Needs Playwright.
const {chromium}=require('playwright'),path=require('path'),out=process.argv[2];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:816,height:1056},deviceScaleFactor:1.25});
await p.goto('file://'+path.join(__dirname,'plan.html'));await p.evaluate(()=>document.fonts.ready);
console.log(await p.evaluate(()=>[...document.querySelectorAll('.bd')].map((x,i)=>{const k=[...x.children],g=k.slice(1).map((e,j)=>e.getBoundingClientRect().top-k[j].getBoundingClientRect().bottom);return (i+1)+': over '+(x.scrollHeight-x.clientHeight)+' gap '+Math.round(Math.min(...g))}).join('\n')));
await p.pdf({path:path.join(__dirname,'../../public/gravity/sample-30-day-plan.pdf'),width:'816px',height:'1056px',printBackground:true});
const s=await p.$$('.pg');for(let i=0;i<s.length;i++)await s[i].screenshot({path:path.join(out,String(i).padStart(2,'0')+'.png')});await b.close()})();
