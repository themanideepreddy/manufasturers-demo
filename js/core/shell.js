/* ===== Core: app shell =====
   Side menu, top bar, drawing the current screen, moving between screens.
   Which screens exist is listed in SCREENS (main.js). */

/* ----- icons + logo ----- */
const ICON = {
  inbox:'<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
  quotes:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  customers:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a3 3 0 0 1 0 6M22 20c0-3-2-5-4-5"/>',
  machines:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  rates:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'
};
const LOGO = `<svg viewBox="0 0 64 44" height="28" aria-label="Manufasturers logo">
  <path fill="#FF5000" d="M2 42V18l14 8v-8l14 8V4h10v16h22v22z"/>
  <rect x="6" y="31" width="5" height="5" fill="#151515"/><rect x="49" y="26" width="5" height="5" fill="#151515"/><rect x="49" y="34" width="5" height="5" fill="#151515"/>
  <g transform="translate(26 33)" fill="#151515"><circle r="6"/>
    <rect x="-1.5" y="-8.5" width="3" height="17"/><rect x="-1.5" y="-8.5" width="3" height="17" transform="rotate(45)"/>
    <rect x="-1.5" y="-8.5" width="3" height="17" transform="rotate(90)"/><rect x="-1.5" y="-8.5" width="3" height="17" transform="rotate(135)"/>
    <circle r="2.4" fill="#FF5000"/></g></svg>`;

/* ----- side menu ----- */
function renderAside(){
  const items=[['inbox','RFQ inbox'],['quotes','Quotes'],['customers','Customers'],['rates','Rate card'],['machines','Machine rate']];
    $('#aside').innerHTML=`<a class="brand" href="index.html" style="text-decoration:none">${LOGO}<span class="wm">MANU<b>FAST</b>URERS</span></a>
    <button class="btn btn-p newbtn" onclick="startNew()">+ New quote</button>
    ${items.map(([k,l])=>`<button class="nav ${S.screen===k?'on':''}" onclick="go('${k}')"><svg viewBox="0 0 24 24">${ICON[k]}</svg>${l}${k==='inbox'&&S.inbox.length?`<span class="cnt">${S.inbox.length}</span>`:''}</button>`).join('')}
    <div class="aside-foot muted">Demo version. Prices use sample rates.</div>`;
}

/* ----- draw everything, then connect fields and save ----- */
function render(){
  renderAside();
  $('#topTitle').textContent=S.shop.name;
  $('#topSub').textContent=S.shop.gstin;
  const scr=SCREENS[S.screen];
  $('#main').innerHTML=scr.view();
  bind(); updateLive(); if(scr.after) scr.after(); saveState();
}

/* numbers that change while you type (live price, machine rate), without redrawing the screen */
function updateLive(){
  const scr=SCREENS[S.screen];
  if(scr && scr.live) scr.live();
}

function go(s){ S.screen=s; render(); window.scrollTo(0,0); }
