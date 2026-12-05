/* ===== Manufasturers demo: sample data =====
   Shop, rates, machines, customers, past quotes, RFQ inbox, blank quote.
   v6: a quote has a list of parts (draft.parts). Loaded first. */

const S = {
  screen:'inbox', step:1, filter:'All', seq:42, reading:null, mode:'time', buyQty:0, lastSpec:'',
  shop:{name:'Your Shop Name', phone:'98XXXXXXXX', gstin:'GSTIN not added', upi:'yourshop@upi', advPct:50},
  rates:{
    materials:[
      {name:'MS (Mild Steel)', rate:72, density:7.85, cutFactor:1},
      {name:'SS 304', rate:240, density:8.0, cutFactor:0.6},
      {name:'Aluminium 5052', rate:320, density:2.68, cutFactor:0.8},
      {name:'GI Sheet', rate:85, density:7.85, cutFactor:1}
    ],
    scrap:10,
    speeds:[[0,25],[1.5,18],[2,12],[3,8],[5,5],[6,4],[8,2.8],[10,2],[12,1.5]],
    shopHr:600, laserPerM:25, perPierce:2, perBend:8, weldPerCm:3,
    powderPerM2:180, minOrder:1500, minMargin:12
  },
  wc:{
    laser:{name:'Fiber laser 3 kW', rate:1200, setup:10, pierceSec:1.5, handleMin:0.5},
    brake:{name:'CNC press brake', rate:900, secPerBend:15, setupFirst:10, setupExtra:5},
    weld:{name:'MIG welding', rate:600, setup:15, cmPerMin:6}
  },
  mhr:{price:2500000, years:7, kw:12, unit:9, cons:250, operator:22000, other:30000, hours:208, util:70},
  customers:[
    {name:'Apex Enclosures', city:'Pune', phone:'9876543210'},
    {name:'Kaveri Pumps Pvt Ltd', city:'Coimbatore', phone:'9876500011'},
    {name:'Mehta Electricals', city:'Rajkot', phone:'9898012345'},
    {name:'Nova Agro Machines', city:'Ludhiana', phone:'9815098150'}
  ],
  quotes:[
    {no:'QT/26-27/0041', date:'01 Dec', days:4, cust:'Nova Agro Machines', part:'Hopper side plate', qty:40, pc:1025, amt:48380, status:'Follow-up',
     d:{parts:[{part:'Hopper side plate', mat:0, t:4, L:800, W:600, qty:40, laser:{on:true,cut:3.2,holes:8}, bend:{on:true,n:2}, powder:{on:false,area:0}}]}},
    {no:'QT/26-27/0040', date:'02 Dec', days:3, cust:'Apex Enclosures', part:'Door frame', qty:50, pc:2144, amt:126496, status:'Won',
     d:{parts:[{part:'Door frame', mat:0, t:2, L:1800, W:700, qty:50, laser:{on:true,cut:6.4,holes:12}, bend:{on:true,n:6}, powder:{on:true,area:2.5}}]}},
    {no:'QT/26-27/0039', date:'30 Nov', days:5, cust:'Mehta Electricals', part:'Meter box', qty:20, pc:950, amt:22420, status:'Sent',
     d:{parts:[{part:'Meter box', mat:3, t:1.2, L:600, W:450, qty:20, laser:{on:true,cut:2.8,holes:6}, bend:{on:true,n:8}, powder:{on:true,area:0.55}}]}},
    {no:'QT/26-27/0038', date:'28 Nov', days:7, cust:'Kaveri Pumps Pvt Ltd', part:'Guard cover', qty:100, pc:520, amt:61360, status:'Lost',
     d:{parts:[{part:'Guard cover', mat:0, t:2, L:450, W:350, qty:100, laser:{on:true,cut:1.9,holes:4}, bend:{on:true,n:3}, powder:{on:true,area:0.32}}]}},
    {no:'QT/26-27/0037', date:'27 Nov', days:8, cust:'Apex Enclosures', part:'Mounting bracket', qty:150, pc:90, amt:15930, status:'Won',
     d:{parts:[{part:'Mounting bracket', mat:0, t:3, L:120, W:80, qty:150, laser:{on:true,cut:0.5,holes:2}, bend:{on:true,n:1}, powder:{on:false,area:0}}]}},
    {no:'QT/26-27/0036', date:'20 Nov', days:15, cust:'Apex Enclosures', part:'Panel side cover', qty:50, pc:545, amt:32155, status:'Won',
     d:{parts:[{part:'Panel side cover', mat:0, t:3, L:500, W:300, qty:50, laser:{on:true,cut:1.6,holes:4}, bend:{on:true,n:4}, powder:{on:true,area:0.3}}]}}
  ],
  inbox:[
    {src:'mail', from:'Nova Agro Machines', subject:'RFQ: Seed drill parts, 3 items', time:'Today 11:20', cust:3,
     parts:[
       {part:'Hopper side plate', mat:0, t:4, L:800, W:600, qty:40, laser:{on:true,cut:3.2,holes:8}, bend:{on:true,n:2}, powder:{on:true,area:0.96},
        flags:['t'], assume:[['Same part as QT/26-27/0041','Previous quote to this customer'],['Thickness: 4 mm','Title block. Please confirm'],['Quantity: 40','Email body']]},
       {part:'Hopper end plate', mat:0, t:4, L:600, W:400, qty:40, laser:{on:true,cut:2.2,holes:6}, bend:{on:true,n:2}, powder:{on:true,area:0.48},
        flags:['laser.cut'], assume:[['Cut length: 2.2 m','Outline plus 6 holes on drawing. Please confirm'],['Quantity: 40','Email body']]},
       {part:'Mounting bracket', mat:0, t:5, L:150, W:100, qty:80, laser:{on:true,cut:0.6,holes:2}, bend:{on:true,n:1}, powder:{on:true,area:0.03},
        flags:[], assume:[['Quantity: 80','Email body, 2 per machine']]}
     ]},
    {src:'mail', from:'Kaveri Pumps Pvt Ltd', subject:'RFQ: Motor base plate, 120 nos', time:'Today 10:42', cust:1,
     parts:[
       {part:'Motor base plate', mat:0, t:6, L:400, W:250, qty:120, laser:{on:true,cut:1.9,holes:6}, bend:{on:false,n:0}, powder:{on:true,area:0.2},
        flags:['t','laser.holes'],
        assume:[['Material: MS','Drawing title block'],['Thickness: 6 mm','Title block, blurry. Please confirm'],['Size: 400 × 250 mm','Drawing dimensions'],['6 holes Ø14','Hole table on drawing'],['Powder coat RAL 7035','Drawing note 4'],['Quantity: 120','Email body']]}
     ]},
    {src:'wa', from:'Mehta Electricals', subject:'Photo: SS cover, 30 pcs', time:'Today 09:15', cust:2,
     parts:[
       {part:'Junction box cover', mat:1, t:1.5, L:300, W:200, qty:30, laser:{on:true,cut:1.2,holes:4}, bend:{on:true,n:4}, powder:{on:false,area:0},
        flags:['L','W','bend.n'],
        assume:[['Material: SS 304','WhatsApp message text'],['Size: 300 × 200 mm','Estimated from photo, no scale. Please confirm'],['4 bends','Counted in photo. Please confirm'],['Quantity: 30','WhatsApp message text']]}
     ]},
    {src:'mail', from:'Apex Enclosures', subject:'Re: Panel side cover, qty 50', time:'Yesterday', cust:0,
     parts:[
       {part:'Panel side cover', mat:0, t:3, L:500, W:300, qty:50, laser:{on:true,cut:1.6,holes:4}, bend:{on:true,n:4}, powder:{on:true,area:0.3},
        flags:[], assume:[['Same part as QT/26-27/0036','Previous order from this customer'],['Quantity: 50','Email body']]}
     ]}
  ]
};

/* one part of a quote */
function blankPart(){ return {
  part:'', mat:0, t:3, L:500, W:300, qty:50,
  laser:{on:true,cut:1.6,holes:4}, bend:{on:true,n:4}, weld:{on:false,cm:0},
  powder:{on:true,area:0.3}, other:{on:false,amt:0},
  flags:[], file:null, assume:[] }; }

/* copy any saved/sample part on top of a blank part, so missing fields get defaults */
function makePart(x){ return Object.assign(blankPart(), JSON.parse(JSON.stringify(x||{}))); }

/* the quote being made: customer + list of parts + order-level terms */
function blankDraft(){ return {
  cust:null, parts:[blankPart()], active:0,
  breaks:[10,25,50,100], transport:1000, markup:20, gst:18,
  terms:'50% advance, balance before dispatch', delivery:'', validity:15,
  from:null, rfq:null, repeatOf:null }; }

S.draft = blankDraft();