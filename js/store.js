/* ===== Manufasturers demo: save in browser (v5) =====
   Saves everything to localStorage on every change, loads it on refresh.
   Data stays on this device and browser only. */

const STORE_KEY = 'manufasturers-demo-v5';   // change this name when the data shape changes (v6)

function saveState(){
  try{
    const {reading, ...keep} = S;              // don't save the "AI is reading..." animation
    localStorage.setItem(STORE_KEY, JSON.stringify(keep));
  }catch(e){ /* storage full or blocked (incognito): demo still works, just not saved */ }
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return;                           // first visit: use sample data
    Object.assign(S, JSON.parse(raw));
    S.reading = null;
    if(S.screen === 'buyer') S.screen = 'new'; // customer page preview: go back to the quote
  }catch(e){
    console.warn('Saved data could not be read. Starting with sample data.');
  }
}

function resetDemo(){
  if(!confirm('Delete all saved data on this device and go back to the sample demo?')) return;
  try{ localStorage.removeItem(STORE_KEY); }catch(e){}
  location.reload();
}

loadState();