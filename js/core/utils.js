/* ===== Core: small helpers used everywhere =====
   Page shortcut, toast message, ₹ formatting, safe text, object paths, dates,
   WhatsApp link, amount in words (lakh / crore). No app data in here. */

/* ----- page ----- */
const $ = s => document.querySelector(s);
function toast(t){ const e=$('#toast'); e.textContent=t; e.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>e.classList.remove('show'),2600); }

/* ----- money ----- */
const inr  = n => '₹' + Math.round(n).toLocaleString('en-IN');
const inr2 = n => '₹' + n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const mround = (x,r) => r>0 ? Math.round(x/r)*r : x;              // like Google Sheets MROUND

/* ----- text ----- */
const esc = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const initials = n => n.split(' ').filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const fileBaseName = name => name.replace(/\.[^.]+$/,'').slice(0,40);   // "bracket-v2.dxf" → "bracket-v2"

/* ----- objects: read/write "ops.0.q" style paths ----- */
const deep = o => JSON.parse(JSON.stringify(o));
const getPath = (o,p) => p.split('.').reduce((a,k)=>a?.[k], o);
function setPath(o,p,v){ const k=p.split('.'); let x=o; for(let i=0;i<k.length-1;i++) x=x[k[i]]; x[k[k.length-1]]=v; }

/* ----- dates ----- */
function isoToday(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
const isoDays = s => { if(!s) return null; const t=new Date(s+'T00:00:00'); return isNaN(t)?null:Math.floor((Date.now()-t)/864e5); };   // days since a yyyy-mm-dd date

/* ----- WhatsApp: open a chat with a ready message (Indian 10-digit number) ----- */
function openWhatsApp(phone, msg){ window.open('https://wa.me/91'+String(phone).slice(-10)+'?text='+encodeURIComponent(msg),'_blank'); }

/* ----- amount in words (Indian: lakh / crore) ----- */
const WORD_ONES=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const WORD_TENS=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
const words2 = n => n<20 ? WORD_ONES[n] : WORD_TENS[Math.floor(n/10)] + (n%10 ? ' '+WORD_ONES[n%10] : '');
const words3 = n => { const h=Math.floor(n/100), r=n%100; return (h ? WORD_ONES[h]+' Hundred'+(r?' ':'') : '') + (r ? words2(r) : ''); };
function words(n){ n=Math.round(n); if(n===0) return 'Zero'; let s='';
  const cr=Math.floor(n/1e7); n%=1e7; const l=Math.floor(n/1e5); n%=1e5; const th=Math.floor(n/1000); n%=1000;
  if(cr) s+=words(cr)+' Crore '; if(l) s+=words2(l)+' Lakh '; if(th) s+=words2(th)+' Thousand '; if(n) s+=words3(n);
  return s.trim(); }
