# manufasturers-demo

Demo of MANUFASTURERS, quoting software for small Indian laser / sheet-metal / fabrication shops.

- Landing page: https://themanideepreddy.github.io/manufasturers-demo/
- App: https://themanideepreddy.github.io/manufasturers-demo/app.html

## Run it on your laptop

Open a terminal in the repo folder, then:

| Ubuntu | Windows |
|---|---|
| `python3 -m http.server 8000` | `python -m http.server 8000` |

Open http://localhost:8000. Keep Chrome DevTools open (F12) with Network → "Disable cache" ticked, otherwise old JS is used.

## Files (organised by feature)

```
index.html                 Landing page (HTML only)
css/landing.css            Landing page styles
js/landing.js              Landing page: your WhatsApp number (WHATSAPP) + footer year

app.html                   The quoting app; loads the files below in order
css/app.css                App styles

js/core/                   Used by everything
  utils.js                 ₹ formatting, safe text, dates, toast, WhatsApp link, amount in words
  state.js                 App state S + sample data (shop, rates, customers, quotes, inbox)
  store.js                 Save / load in the browser (localStorage)
  fields.js                Input fields and how typing updates S
  shell.js                 Side menu, top bar, render()
js/pricing/
  pricing.js               ALL costing (Google Sheet logic), GST type, profit-guard warnings
  self-test.js             Formula check (Sheet test case)
js/inbox/inbox.js          RFQ inbox screen
js/quotes/quotes.js        Quote register, quote numbers, reminders, Excel export, saving quotes
js/customers/customers.js  Customers screen and add customer
js/rate-card/rate-card.js  Rate card screen (shop, rules, materials, operation rates)
js/machine-rate/machine-rate.js  Machine hour rate calculator
js/drawings/
  upload.js                Drawing upload: picks DXF / STEP reader, demo AI for PDF/photo
  dxf.js                   DXF reading + preview card
  step.js                  STEP reading (occt-import-js from CDN) + 3D view
js/new-quote/
  wizard.js                6-step wizard, step bar, live price panel
  steps.js                 Steps 1–5 (customer, part, operations, terms, review)
  parts.js                 Add / copy / remove parts, operations on a part
  describe-part.js         "MS 3 mm 500 by 300 …" typed description
  quote-document.js        Step 6: printable quotation, UPI QR, Share on WhatsApp
js/customer-page/customer-page.js  Customer page preview (choose qty, PO, accept)
js/main.js                 List of screens + start (loaded last)
```

To change prices, edit only `js/pricing/pricing.js`, then run Rate card → "Run test".
New file? Add a `<script>` line in `app.html` (core first, `main.js` last).

## Working together (Ubuntu + Windows)

1. Before you start: `git pull`
2. Make changes on a branch: `git switch -c short-name`
3. Commit and push: `git add .` → `git commit -m "what changed"` → `git push -u origin short-name`
4. Open a pull request on GitHub; the other person checks it and merges.
5. After merging, both run `git switch main` and `git pull`.

Avoid editing the same file at the same time; tell each other on WhatsApp first.
Line endings are fixed by `.gitattributes`, so Windows and Ubuntu do not fight over them.
