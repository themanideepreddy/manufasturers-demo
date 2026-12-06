/* ===== Feature: Customer page (demo) =====
   What the customer sees when they open the quote link: choose quantity, enter PO, accept.
   Accepting saves the quote as Won (saveQuote in quotes.js). Real links need the backend (Phase B2). */

function scrBuyer(){
  const d=S.draft, cu=S.customers[d.cust]||{name:'Customer'}, single=d.parts.length===1;
  let body='';
  if(single){
    const p=d.parts[0];
    const br=[...new Set([...d.breaks.filter(x=>x>0), p.qty])].sort((a,b)=>a-b);
    body=`<div class="muted" style="margin:14px 0">${esc(p.part||'Part')} · ${partSpec(p)}</div>
      <div class="b" style="margin-bottom:8px">Choose quantity</div>
      ${br.map(x=>{const c=calc(p,x);return `<div class="cust ${x===S.buyQty?'sel':''}" style="margin-bottom:8px" onclick="S.buyQty=${x};render()">
        <div class="grow"><div class="b">${x} pcs</div><div class="muted">${inr(c.price)} / pc + GST</div></div>
        <div class="amt">${inr(c.price*x*(1+(+d.gst||0)/100))}</div></div>`;}).join('')}`;
  } else {
    const t=totals();
    body=`<div class="b" style="margin:14px 0 8px">${d.parts.length} parts</div>
      <table>${t.lines.map((l,i)=>`<tr><td>${i+1}. <b>${esc(l.p.part||'Part '+(i+1))}</b><div class="muted">${partSpec(l.p)}</div></td>
        <td class="r">${l.p.qty} × ${inr(l.c.price)}</td><td class="r amt">${inr(l.amt)}</td></tr>`).join('')}
        <tr class="tot"><td>Total incl. GST ${d.gst}%</td><td></td><td class="r">${inr(t.grand)}</td></tr></table>`;
  }
  return `<div class="row noprint"><button class="btn btn-s" onclick="go('new')">← Back to quote</button>
      <span class="muted">This is what your customer sees when they open the quote link (demo).</span></div>
    <div class="card" style="max-width:720px;margin-top:14px">
      <div class="row"><div class="grow"><div class="qp-shop">${esc(S.shop.name)}</div><div class="muted">Quotation ${qno()} · for ${esc(cu.name)}</div></div>
        <span class="tag t-Sent">Valid ${d.validity} days</span></div>
      ${body}
      <div class="muted" style="margin-top:8px">Delivery: ${esc(deliveryText())}</div>
      <div class="g2"><div><label class="f">Your PO number</label><input id="po" type="text" placeholder="PO-2026-118"></div>
        <div><label class="f">Attach PO (optional)</label><input type="file"></div></div>
      <button class="btn btn-p" style="margin-top:16px;width:100%" onclick="buyerAccept()">Accept quote</button>
      <div class="muted" style="margin-top:10px;text-align:center">Prices include GST ${d.gst}% · ${esc(d.terms)}</div>
    </div>`;
}

function openBuyer(){ if(S.draft.cust===null){toast('Pick a customer first');return;} S.buyQty=S.draft.parts[0].qty; go('buyer'); }
function buyerAccept(){
  const po=(($('#po')||{}).value||'').trim();
  if(S.draft.parts.length===1) S.draft.parts[0].qty=S.buyQty;
  saveQuote('Won',po);
}
