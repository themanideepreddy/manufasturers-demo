/* ===== Core: app state + sample data (same structure as the Google Sheet) =====
   S holds everything: screen, shop, rate card, machine rate inputs, customers, quotes, RFQ inbox,
   and the quote being made (S.draft). store.js saves S in the browser.
   If you change the shape of S, change STORE_KEY in store.js. */

const UNITS  = ['per m','per bend','per hole','per m²','per cm','per piece','per kg','per minute'];
const SHAPES = ['Sheet/Plate','Round bar','Pipe'];

/* Settings + Materials + Rates tabs. The first 4 operation rows and MS are your Sheet's test values; the rest are samples. */
function defaultRates(){ const d=isoToday(); return {
  markup:20, gst:18, rounding:1, rejection:0, warnDays:15, minMargin:12, validity:7,
  payment:'50% advance, balance before dispatch', delivery:'7 working days from PO and advance',
  materials:[
    {name:'MS',     density:7.85, rate:65,  date:d, scrap:10, supplier:''},
    {name:'GI',     density:7.85, rate:80,  date:d, scrap:10, supplier:''},
    {name:'EN8',    density:7.85, rate:85,  date:d, scrap:10, supplier:''},
    {name:'SS304',  density:7.93, rate:240, date:d, scrap:10, supplier:''},
    {name:'SS316',  density:7.98, rate:320, date:d, scrap:10, supplier:''},
    {name:'Al5052', density:2.68, rate:330, date:d, scrap:10, supplier:''},
    {name:'Al6061', density:2.70, rate:340, date:d, scrap:10, supplier:''},
    {name:'Brass',  density:8.5,  rate:600, date:d, scrap:10, supplier:''}
  ],
  ops:[
    {op:'Laser cutting',  mat:'MS',  from:0,    to:3,   unit:'per m',    rate:25,  setup:1500, min:0},
    {op:'Laser cutting',  mat:'MS',  from:3.01, to:12,  unit:'per m',    rate:45,  setup:1500, min:0},
    {op:'Laser cutting',  mat:'Any', from:0,    to:6,   unit:'per m',    rate:60,  setup:1500, min:0},
    {op:'Bending',        mat:'Any', from:0,    to:6,   unit:'per bend', rate:10,  setup:0,    min:0},
    {op:'Drilling',       mat:'Any', from:0,    to:999, unit:'per hole', rate:5,   setup:0,    min:0},
    {op:'Powder coating', mat:'Any', from:0,    to:999, unit:'per m²',   rate:120, setup:0,    min:0},
    {op:'Welding',        mat:'Any', from:0,    to:999, unit:'per cm',   rate:3,   setup:0,    min:0},
    {op:'Tapping',        mat:'Any', from:0,    to:999, unit:'per hole', rate:8,   setup:0,    min:0}
  ]
}; }

/* short way to write a sample sheet-metal part */
function sp(part, mat, t, L, W, qty, cut, bends, holes, powder, extra){
  const ops=[];
  if(cut)    ops.push({op:'Laser cutting',  q:cut});
  if(bends)  ops.push({op:'Bending',        q:bends});
  if(holes)  ops.push({op:'Drilling',       q:holes});
  if(powder) ops.push({op:'Powder coating', q:powder});
  return Object.assign({part, drawing:'', mat, shape:'Sheet/Plate', t, L, W, qty, ops}, extra||{});
}

const S = {
  screen:'inbox', step:1, filter:'All', seq:42, reading:null, buyQty:0, lastSpec:'',
  shop:{name:'Your Shop Name', address:'Plot no., Industrial area, Hyderabad', phone:'98XXXXXXXX', gstin:'GSTIN not added', state:'Telangana',
        upi:'yourshop@upi', advPct:50, bank:'', account:'', ifsc:''},
  rates: defaultRates(),
  mhr:{emi:60000, rent:20000, salaries:45000, maint:5000, kw:12, load:0.7, unit:9, cons:150, shifts:1, hours:8, days:26, eff:75, speed:8},
  customers:[
    {name:'Sri Sai Engineering', phone:'9849012345', city:'Hyderabad', state:'Telangana', gstin:'', markup:''},
    {name:'Apex Enclosures', phone:'9876543210', city:'Pune', state:'Maharashtra', gstin:'', markup:''},
    {name:'Kaveri Pumps Pvt Ltd', phone:'9876500011', city:'Coimbatore', state:'Tamil Nadu', gstin:'', markup:15},
    {name:'Mehta Electricals', phone:'9898012345', city:'Rajkot', state:'Gujarat', gstin:'', markup:''},
    {name:'Nova Agro Machines', phone:'9815098150', city:'Ludhiana', state:'Punjab', gstin:'', markup:''}
  ],
  quotes:[
    {no:'QT/26-27/0041', date:'01 Dec', days:4, cust:'Nova Agro Machines', part:'Hopper side plate', qty:40, pc:1025, amt:48380, status:'Follow-up',
     d:{parts:[sp('Hopper side plate','MS',4,800,600,40,3.2,2,8,0)]}},
    {no:'QT/26-27/0040', date:'02 Dec', days:3, cust:'Apex Enclosures', part:'Door frame', qty:50, pc:2144, amt:126496, status:'Won',
     d:{parts:[sp('Door frame','MS',2,1800,700,50,6.4,6,12,2.5)]}},
    {no:'QT/26-27/0039', date:'30 Nov', days:5, cust:'Mehta Electricals', part:'Meter box', qty:20, pc:950, amt:22420, status:'Sent',
     d:{parts:[sp('Meter box','GI',1.2,600,450,20,2.8,8,6,0.55)]}},
    {no:'QT/26-27/0038', date:'28 Nov', days:7, cust:'Kaveri Pumps Pvt Ltd', part:'Guard cover', qty:100, pc:520, amt:61360, status:'Lost',
     d:{parts:[sp('Guard cover','MS',2,450,350,100,1.9,3,4,0.32)]}},
    {no:'QT/26-27/0037', date:'27 Nov', days:8, cust:'Apex Enclosures', part:'Mounting bracket', qty:150, pc:90, amt:15930, status:'Won',
     d:{parts:[sp('Mounting bracket','MS',3,120,80,150,0.5,1,2,0)]}},
    {no:'QT/26-27/0036', date:'20 Nov', days:15, cust:'Apex Enclosures', part:'Panel side cover', qty:50, pc:545, amt:32155, status:'Won',
     d:{parts:[sp('Panel side cover','MS',3,500,300,50,1.6,4,4,0.3)]}}
  ],
  inbox:[
    {src:'mail', from:'Nova Agro Machines', subject:'RFQ: Seed drill parts, 3 items', time:'Today 11:20', cust:4,
     parts:[
       sp('Hopper side plate','MS',4,800,600,40,3.2,2,8,0.96,{flags:['t'], assume:[['Same part as QT/26-27/0041','Previous quote to this customer'],['Thickness: 4 mm','Title block. Please confirm'],['Quantity: 40','Email body']]}),
       sp('Hopper end plate','MS',4,600,400,40,2.2,2,6,0.48,{flags:['ops.0.q'], assume:[['Cut length: 2.2 m','Outline on drawing. Please confirm'],['Quantity: 40','Email body']]}),
       sp('Mounting bracket','MS',5,150,100,80,0.6,1,2,0.03,{assume:[['Quantity: 80','Email body, 2 per machine']]})
     ]},
    {src:'mail', from:'Kaveri Pumps Pvt Ltd', subject:'RFQ: Motor base plate, 120 nos', time:'Today 10:42', cust:2,
     parts:[
       sp('Motor base plate','MS',6,400,250,120,1.9,0,6,0.2,{flags:['t','ops.1.q'],
         assume:[['Material: MS','Drawing title block'],['Thickness: 6 mm','Title block, blurry. Please confirm'],['Size: 400 × 250 mm','Drawing dimensions'],['6 holes Ø14','Hole table on drawing'],['Powder coat RAL 7035','Drawing note 4'],['Quantity: 120','Email body']]})
     ]},
    {src:'wa', from:'Mehta Electricals', subject:'Photo: SS cover, 30 pcs', time:'Today 09:15', cust:3,
     parts:[
       sp('Junction box cover','SS304',1.5,300,200,30,1.2,4,4,0,{flags:['L','W','ops.1.q'],
         assume:[['Material: SS304','WhatsApp message text'],['Size: 300 × 200 mm','Estimated from photo, no scale. Please confirm'],['4 bends','Counted in photo. Please confirm'],['Quantity: 30','WhatsApp message text']]})
     ]},
    {src:'mail', from:'Apex Enclosures', subject:'Re: Panel side cover, qty 50', time:'Yesterday', cust:1,
     parts:[
       sp('Panel side cover','MS',3,500,300,50,1.6,4,4,0.3,{assume:[['Same part as QT/26-27/0036','Previous order from this customer'],['Quantity: 50','Email body']]})
     ]}
  ]
};

/* one part of a quote (defaults = your Sheet's test case) */
function blankPart(){ return {
  part:'', drawing:'', mat:'MS', shape:'Sheet/Plate', t:3, L:500, W:300, qty:50,
  ops:[{op:'Laser cutting',q:1.6},{op:'Bending',q:4},{op:'Drilling',q:4},{op:'Powder coating',q:0.3}],
  flags:[], file:null, assume:[], dxf:null }; }

/* copy any saved/sample part on top of a blank part, so missing fields get defaults */
function makePart(x){ return Object.assign(blankPart(), JSON.parse(JSON.stringify(x||{}))); }

/* the quote being made: customer + parts + order-level charges and terms */
function blankDraft(){ const R=S.rates; return {
  cust:null, parts:[blankPart()], active:0,
  breaks:[10,25,50,100], inspection:0, packing:0, transport:1000,
  markup:R.markup, gst:R.gst, terms:R.payment, delivery:R.delivery, validity:R.validity,
  from:null, rfq:null, repeatOf:null }; }

S.draft = blankDraft();

/* the part being edited in the quote */
const curPart = () => S.draft.parts[S.draft.active] || S.draft.parts[0];
