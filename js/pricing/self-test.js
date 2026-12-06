/* ===== Pricing: formula check =====
   Your Google Sheet's test case on the sample rates. Run it from Rate card → "Run test",
   or type selfTest() in the browser console. If a check fails after a pricing change, the maths changed. */

function selfTest(){
  const keepR=S.rates, keepD=S.draft, out=[];
  try{
    S.rates=defaultRates();
    S.draft=blankDraft();
    Object.assign(S.draft,{cust:null, inspection:0, packing:0, transport:1000, markup:20, gst:18});
    const p=S.draft.parts[0];
    Object.assign(p,{mat:'MS', shape:'Sheet/Plate', L:500, W:300, t:3, qty:50,
      ops:[{op:'Laser cutting',q:1.6},{op:'Bending',q:4},{op:'Drilling',q:4},{op:'Powder coating',q:0.3}]});
    const c=calc(p,50), t=totals();
    const chk=(name,got,want)=>out.push({name, got, want, ok:got===want});
    chk('Weight (kg)', c.kg.toFixed(2), '3.53');
    chk('Cost per piece (₹)', c.per.toFixed(2), '438.57');
    chk('Price per piece (₹)', String(c.price), '526');
    chk('Amount before GST (₹)', String(Math.round(t.sub)), '26300');
    chk('GST (₹)', String(Math.round(t.gst)), '4734');
    chk('Total (₹)', String(Math.round(t.grand)), '31034');
    [[10,766],[25,586],[50,526],[100,496]].forEach(([q,w])=>chk(`Break ${q} pcs (₹/pc)`, String(calc(p,q).price), String(w)));
  } finally { S.rates=keepR; S.draft=keepD; }
  return out;
}
