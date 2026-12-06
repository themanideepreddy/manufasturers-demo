/* ===== New quote: step 6, the quotation =====
   The white printable quote (Download PDF = browser print), GST rows, UPI advance QR, Share on WhatsApp. */

/* CGST + SGST rows, or one IGST row */
function taxRows(t, right){
  const g=+S.draft.gst||0;
  return t.type==='IGST'
    ? `<tr><td>IGST ${g}%</td><td ${right}>${inr2(t.gst)}</td></tr>`
    : `<tr><td>CGST ${g/2}%</td><td ${right}>${inr2(t.gst/2)}</td></tr><tr><td>SGST ${g/2}%</td><td ${right}>${inr2(t.gst/2)}</td></tr>`;
}

function stepDocument(){
  const d=S.draft, t=totals(), cu=S.customers[d.cust]||{name:'—',city:'',state:'',gstin:''}, adv=advanceAmount(t), single=d.parts.length===1, p0=d.parts[0], sh=S.shop, R='style="text-align:right"';
       return `<div class="paper">
         <div class="qp-h"><div><div class="qp-shop">${esc(sh.name)}</div><div class="pm">${esc(sh.address)}</div><div class="pm">Phone: ${esc(sh.phone)} · GSTIN: ${esc(sh.gstin)}</div></div>
           <div style="text-align:right"><div style="color:#C23D00;font-weight:700;letter-spacing:.5px">QUOTATION</div><div>${qno()}</div>
             <div class="pm">Date: ${new Date().toLocaleDateString('en-IN')}</div><div class="pm">Valid for ${d.validity} days</div></div></div>
         <div style="margin-bottom:12px"><b>To:</b> ${esc(cu.name)}${cu.city?', '+esc(cu.city):''}${cu.state?', '+esc(cu.state):''}${cu.gstin?`<div class="pm">GSTIN: ${esc(cu.gstin)}</div>`:''}</div>
         <table><tr><th>#</th><th>Part and specification</th><th ${R}>Qty</th><th ${R}>Rate ₹</th><th ${R}>Amount ₹</th></tr>
           ${t.lines.map((l,i)=>`<tr><td>${i+1}</td><td><b>${esc(l.p.part||'Part '+(i+1))}</b>${l.p.drawing?` <span class="pm">(Dwg ${esc(l.p.drawing)})</span>`:''}<div class="pm">${partSpec(l.p)}</div></td>
             <td ${R}>${l.p.qty}</td><td ${R}>${inr(l.c.price)}</td><td ${R}>${inr(l.amt)}</td></tr>`).join('')}</table>
         ${single?`<div class="pm" style="margin-top:12px">Price at other quantities</div>
           <table><tr><th>Quantity</th><th ${R}>Rate / pc</th><th ${R}>Amount</th></tr>
           ${d.breaks.filter(x=>x>0).map(x=>{const b=calc(p0,x);return `<tr><td>${x} pcs</td><td ${R}>${inr(b.price)}</td><td ${R}>${inr(b.price*x)}</td></tr>`;}).join('')}</table>`:''}
         <table style="margin-top:12px"><tr><td>Subtotal</td><td ${R}>${inr2(t.sub)}</td></tr>
           ${taxRows(t,R)}
           <tr class="tot"><td>Total</td><td ${R}>${inr2(t.grand)}</td></tr></table>
         <div class="pm">Rupees ${words(t.grand)} only</div>
         <div style="margin-top:14px"><b>Payment:</b> ${esc(d.terms)}<br><b>Delivery:</b> ${esc(deliveryText())}<br><span class="pm">Prices are based on today's steel rates.</span></div>
         ${sh.bank||sh.account?`<div class="pm" style="margin-top:8px">Bank: ${esc(sh.bank)} · A/c: ${esc(sh.account)} · IFSC: ${esc(sh.ifsc)}</div>`:''}
         ${sh.upi?`<div style="display:flex;gap:14px;align-items:center;margin-top:14px;border:1px solid #E5E5E5;border-radius:8px;padding:10px">
           <div id="qr"></div><div><b>Advance ${sh.advPct}%: ${inr(adv)}</b><div class="pm">Scan with any UPI app, or pay to ${esc(sh.upi)}</div></div></div>`:''}
         <div style="margin-top:28px;text-align:right">For ${esc(sh.name)}<br><span class="pm">Authorised signatory</span></div>
         <div class="made">Made with MANUFASTURERS</div></div>
       <div class="row noprint" style="flex-wrap:wrap">
         <button class="btn btn-wa" onclick="shareWA()">Share on WhatsApp</button>
         <button class="btn btn-s" onclick="window.print()">Download PDF</button>
         <button class="btn btn-s" onclick="openBuyer()">Preview customer page</button>
         <button class="btn btn-s" onclick="saveQuote('Draft')">Save as draft</button></div>`;
}

/* UPI QR for the advance (qrcodejs from CDN; hidden if it did not load) */
function drawQR(){
  const el=$('#qr'); if(!el) return;
  if(!window.QRCode){ el.style.display='none'; return; }
  const adv=advanceAmount(totals());
  const pa=String(S.shop.upi).replace(/[^a-zA-Z0-9.@_-]/g,'');
  const link=`upi://pay?pa=${pa}&pn=${encodeURIComponent(S.shop.name)}&am=${adv}&cu=INR&tn=${encodeURIComponent(qno())}`;
  el.innerHTML=''; new QRCode(el,{text:link,width:96,height:96,colorDark:'#000000',colorLight:'#ffffff'});
}

function shareWA(){
  const d=S.draft, c=S.customers[d.cust], t=totals(), adv=advanceAmount(t);
  if(!c||!c.phone){toast('Customer has no WhatsApp number');return;}
  const single=t.lines.length===1;
  const what=single?(d.parts[0].part||'your part'):`${t.lines.length} parts`;
  const items=single
    ? `Qty ${t.lines[0].p.qty} nos: Rs ${t.lines[0].c.price} per piece + GST ${d.gst}%\n`
    : t.lines.map((l,i)=>`${i+1}. ${l.p.part||'Part '+(i+1)}: ${l.p.qty} × ${inr(l.c.price)} = ${inr(l.amt)}`).join('\n')+`\nSubtotal ${inr(t.sub)} + GST ${d.gst}%\n`;
  const msg=`Quotation ${qno()} from ${S.shop.name}\nFor: ${c.name}, ${what}\n`+items+
    `Total: ${inr(t.grand)} incl. GST\n`+
    `Delivery: ${deliveryText()}. Valid for ${d.validity} days.\n`+
    (S.shop.upi?`Advance ${S.shop.advPct}%: ${inr(adv)} via UPI to ${S.shop.upi}\n`:'')+
    `PDF attached.\n– ${S.shop.name}, ${S.shop.phone}`;
  openWhatsApp(c.phone, msg);
}
