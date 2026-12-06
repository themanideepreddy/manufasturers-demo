/* ===== Core: input fields =====
   Every input has data-k (path inside the object, e.g. "ops.0.q") and data-o (which object:
   part, draft, rates, shop or mhr). bind() writes what you type straight into S. */

const objFor = o => o==='rates'?S.rates : o==='shop'?S.shop : o==='mhr'?S.mhr : o==='part'?curPart() : S.draft;

/* labelled field; flagged part fields get the orange "Please confirm" outline */
function fld(label,k,o='part',text=false){
  const fl = o==='part' && curPart().flags.includes(k);
  const type = text==='date' ? 'type="date"' : text ? 'type="text"' : 'type="number" step="any" inputmode="decimal" data-num';
  return `<div class="fld${fl?' flag':''}"><label class="f">${label}</label>
    <input data-k="${k}" data-o="${o}" ${type} value="${esc(getPath(objFor(o),k))}">
    ${fl?'<div class="flagnote">⚠ Please confirm</div>':''}</div>`;
}
function sel(label,k,o,options){
  const v=getPath(objFor(o),k) ?? '', fl=o==='part'&&curPart().flags.includes(k);
  const list=options.includes(v)?options:[v,...options];
  return `<div class="fld${fl?' flag':''}"><label class="f">${label}</label>
    <select data-k="${k}" data-o="${o}">${list.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>
    ${fl?'<div class="flagnote">⚠ Please confirm</div>':''}</div>`;
}

/* compact cells for the Rate card tables */
const cIn=(k,num)=>`<input data-k="${k}" data-o="rates" ${num?'type="number" step="any" inputmode="decimal" data-num':'type="text"'} value="${esc(getPath(S.rates,k))}" style="height:36px">`;
const cDate=k=>`<input data-k="${k}" data-o="rates" type="date" value="${esc(getPath(S.rates,k))}" style="height:36px">`;
const cSel=(k,opts)=>{ const v=getPath(S.rates,k) ?? '', list=opts.includes(v)?opts:[v,...opts];
  return `<select data-k="${k}" data-o="rates" style="height:36px">${list.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`; };

/* connect every field on screen to S (called after each render) */
function bind(){
  document.querySelectorAll('[data-k]').forEach(el=>{
    el.oninput=()=>{
      const o=objFor(el.dataset.o);
      const v=('num' in el.dataset)?(parseFloat(el.value)||0):el.value;
      setPath(o,el.dataset.k,v);
      if(el.dataset.o==='part'){
        const p=curPart();
        if(p.flags.includes(el.dataset.k)){
          p.flags=p.flags.filter(f=>f!==el.dataset.k);
          const w=el.closest('.fld'); if(w){ w.classList.remove('flag'); w.querySelector('.flagnote')?.remove(); }
        }
        if(el.dataset.k==='shape'){ render(); return; }     // labels change with shape
      }
      if(o===S.shop){ $('#topTitle').textContent=S.shop.name; $('#topSub').textContent=S.shop.gstin; }
      updateLive(); saveState();
    };
  });
}
