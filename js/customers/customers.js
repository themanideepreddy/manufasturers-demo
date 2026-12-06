/* ===== Feature: Customers =====
   Customer cards (also used on step 1 of a new quote), search, add customer, start a quote for a customer.
   Customer markup override is in pricing.js (custMarkup). */

function custForm(){
  return `<details class="card"><summary>+ Add new customer</summary>
    <div class="g3"><div><label class="f">Company name</label><input id="nc_name" type="text"></div>
    <div><label class="f">WhatsApp number (10 digits)</label><input id="nc_phone" type="tel" inputmode="numeric"></div>
    <div><label class="f">City</label><input id="nc_city" type="text"></div>
    <div><label class="f">State (for CGST/SGST or IGST)</label><input id="nc_state" type="text" placeholder="${esc(S.shop.state)}"></div>
    <div><label class="f">GSTIN</label><input id="nc_gstin" type="text"></div>
    <div><label class="f">Markup override % (blank = default)</label><input id="nc_markup" type="number" step="any"></div></div>
    <button class="btn btn-p" style="margin-top:14px" onclick="addCust()">Save customer</button></details>`;
}
/* selectable = step 1 of a new quote (click picks); otherwise click starts a new quote */
function custCards(selectable){
  return S.customers.map((c,i)=>`
    <div class="cust ${selectable&&S.draft.cust===i?'sel':''}" data-name="${esc(c.name.toLowerCase())}" onclick="${selectable?`pickCust(${i})`:`newFor(${i})`}">
      <div class="av">${esc(initials(c.name))}</div>
      <div class="grow"><div class="b">${esc(c.name)}</div>
        <div class="muted">${esc(c.city||'')}${c.state?', '+esc(c.state):''} · ${esc(c.phone||'no number')}${c.markup!==''&&c.markup!=null?' · markup '+esc(c.markup)+'%':''}</div></div>
      ${selectable?'':'<span class="muted">New quote →</span>'}
    </div>`).join('');
}
function scrCustomers(){
  return `<h1>Customers</h1><div class="sub">Click a customer to start a quote</div>
    <input type="search" placeholder="Search customers" onkeyup="filterCust(this.value)" style="margin-bottom:14px;max-width:360px">
    ${custForm()}<div class="custgrid">${custCards(false)}</div>`;
}

/* ----- actions ----- */
function filterCust(q){ q=q.toLowerCase(); document.querySelectorAll('.cust').forEach(e=>e.style.display=e.dataset.name.includes(q)?'':'none'); }
function pickCust(i){ S.draft.cust=i; S.draft.markup=custMarkup(i); render(); }
function newFor(i){ S.draft=blankDraft(); S.draft.cust=i; S.draft.markup=custMarkup(i); S.step=2; go('new'); }
function addCust(){
  const name=$('#nc_name').value.trim(); if(!name){toast('Enter a company name');return;}
  const mk=$('#nc_markup').value.trim();
  S.customers.push({name, phone:$('#nc_phone').value.replace(/\D/g,'').slice(-10), city:$('#nc_city').value.trim(),
    state:$('#nc_state').value.trim()||S.shop.state, gstin:$('#nc_gstin').value.trim(), markup:mk===''?'':parseFloat(mk)});
  if(S.screen==='new'){ S.draft.cust=S.customers.length-1; S.draft.markup=custMarkup(S.draft.cust); }
  render(); toast('Customer added');
}
