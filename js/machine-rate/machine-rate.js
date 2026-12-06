/* ===== Feature: Machine rate =====
   What one running hour of a machine really costs (MachineRate tab of the Google Sheet).
   The result updates while you type (machineRateLive). */

function mhrTotal(){
  const m=S.mhr;
  const fixed=(+m.emi||0)+(+m.rent||0)+(+m.salaries||0)+(+m.maint||0);           // B15
  const hours=(+m.shifts||0)*(+m.hours||0)*(+m.days||0)*(+m.eff||0)/100;          // B16
  const fixedHr=fixed/Math.max(1,hours);                                          // B17
  const varHr=(+m.kw||0)*(+m.load||0)*(+m.unit||0)+(+m.cons||0);                  // B18
  const total=fixedHr+varHr;                                                      // B19
  return {fixed, hours, fixedHr, varHr, total, perM:total/(Math.max(0.01,+m.speed||0)*60)};
}

function scrMachines(){
  return `<h1>Machine rate</h1><div class="sub">What one running hour of a machine really costs you. Use it to set your ₹ rates in the Rate card.</div>
    <div class="g2" style="gap:0 16px;align-items:start">
      <div class="card"><div class="b">Monthly costs for this machine</div>
        <div class="g2">${fld('EMI (₹/month)','emi','mhr')}${fld('Rent share (₹/month)','rent','mhr')}${fld('Salaries (₹/month)','salaries','mhr')}${fld('Maintenance (₹/month)','maint','mhr')}</div>
        <div class="b" style="margin-top:14px">Running cost</div>
        <div class="g2">${fld('Machine kW','kw','mhr')}${fld('Load factor (e.g. 0.7)','load','mhr')}${fld('₹ per unit of electricity','unit','mhr')}${fld('Consumables ₹ per hour','cons','mhr')}</div>
        <div class="b" style="margin-top:14px">Working time</div>
        <div class="g2">${fld('Shifts per day','shifts','mhr')}${fld('Hours per shift','hours','mhr')}${fld('Working days per month','days','mhr')}${fld('Efficiency (%)','eff','mhr')}</div></div>
      <div class="card"><div class="b" style="margin-bottom:6px">Result</div><div id="mhrOut"></div>
        ${fld('Cutting speed for the ₹/metre check (m/min)','speed','mhr')}</div>
    </div>`;
}

function mhrHTML(){
  const r=mhrTotal();
  return [['Fixed cost per month',inr(r.fixed)],['Billable hours per month',r.hours.toFixed(0)+' hrs'],['Fixed cost per hour',inr(r.fixedHr)+'/hr'],['Variable cost per hour',inr(r.varHr)+'/hr']]
    .map(x=>`<div class="li"><span>${x[0]}</span><span>${x[1]}</span></div>`).join('')
    +`<div class="li" style="border:0;font-weight:700;font-size:15px"><span>Machine hour rate</span><span style="color:var(--brand-ink)">${inr(r.total)}/hr</span></div>
      <div class="muted" style="margin-top:6px">At ${esc(S.mhr.speed)} m/min cutting speed, that is ${inr2(r.perM)} per metre of cutting (cost only, before profit, gas and setup).</div>`;
}
function machineRateLive(){ const o=$('#mhrOut'); if(o) o.innerHTML=mhrHTML(); }
