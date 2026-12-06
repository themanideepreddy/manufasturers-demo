/* ===== Landing page (index.html) =====
   Points every "Get early access" / "Join the waitlist" button (data-wa) at your WhatsApp, and sets the footer year. */

const WHATSAPP = '91XXXXXXXXXX';   // ← your WhatsApp number: 91 + 10 digits, no + or spaces
const WA_TEXT = 'Hi, I run a fabrication shop and I want early access to Manufasturers.\nShop name:\nCity:\nPeople in shop:';
document.querySelectorAll('[data-wa]').forEach(a=>{
  a.href='https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent(WA_TEXT);
  a.target='_blank'; a.rel='noopener';
});
document.getElementById('yr').textContent=new Date().getFullYear();
