/* ===== Start the app (loaded last) =====
   SCREENS lists every screen: view = its HTML, live = numbers updated while typing, after = runs after drawing.
   To add a screen: write its file in its own folder, add a <script> line in app.html, add it here. */

const SCREENS = {
  inbox:     {view:scrInbox},
  quotes:    {view:scrQuotes},
  new:       {view:scrNew, live:newQuoteLive, after:drawQR},
  customers: {view:scrCustomers},
  machines:  {view:scrMachines, live:machineRateLive},
  rates:     {view:scrRates},
  buyer:     {view:scrBuyer}
};

loadState();
render();
