/* ===== Feature: RFQ inbox =====
   Enquiries from email and WhatsApp (sample data for now). Opening one starts a quote with its parts filled in. */

function scrInbox(){
  const rows = S.inbox.map((r,i)=>{
    const nf=r.parts.reduce((a,p)=>a+(p.flags||[]).length,0);
    return `
    <tr class="click" onclick="openRFQ(${i})">
      <td style="width:48px"><span class="src ${r.src==='wa'?'src-wa':''}">${r.src==='wa'?'WA':'@'}</span></td>
      <td><div class="b">${esc(r.from)}</div><div class="muted">${esc(r.subject)}${r.parts.length>1?' · '+r.parts.length+' parts':''}</div></td>
      <td class="muted">${r.time}</td>
      <td><span class="tag ${nf?'t-Follow-up':'t-Won'}">${nf? nf+' fields to check':'Draft ready'}</span></td>
      <td class="r"><button class="btn btn-s btn-sm">Open draft →</button></td>
    </tr>`;}).join('');
  return `<h1>RFQ inbox</h1><div class="sub">Enquiries from email and WhatsApp, pre-read by AI</div>
    <div class="banner"><b>AI reads, you decide.</b> AI only fills in part details. Every rupee comes from your Rate card, and nothing is sent until you check it.</div>
    <div class="card">${S.inbox.length
      ? `<table><tr><th></th><th>From</th><th>Received</th><th>Status</th><th></th></tr>${rows}</table>`
      : '<div class="muted">All caught up. No new enquiries.</div>'}</div>
    <div class="card muted">Forward RFQ emails to <b>rfq-yourshop@manufasturers.in</b> (demo address) or share drawings to your shop's WhatsApp number.</div>`;
}

function openRFQ(i){
  const r=S.inbox[i], d=blankDraft();
  d.parts=r.parts.map(makePart); d.active=0;
  d.cust=r.cust; d.markup=custMarkup(r.cust); d.from=r.src; d.rfq=i;
  S.draft=d; S.step=2; S.lastSpec=''; go('new');
  if(d.parts.length>1) toast(`${d.parts.length} parts found in this enquiry. Check each one.`);
}
