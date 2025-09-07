// ---- Login
const loginForm = document.getElementById('loginForm');
const mainApp = document.getElementById('mainApp');

loginForm.addEventListener('submit', e=>{
  e.preventDefault();
  const user = document.getElementById('username').value.trim();
  const pass = document.getElementById('password').value.trim();
  // demo: allow any user
  if(user && pass){
    loginForm.parentElement.style.display = 'none';
    mainApp.style.display = 'block';
  } else {
    alert('সঠিক username এবং password দিন');
  }
});

// -------- Accounting JS (আগের কোড 그대로)
const LS_KEY = 'modi_tx_v2';
let transactions = JSON.parse(localStorage.getItem(LS_KEY) || '[]');

// Elements
const txForm = document.getElementById('txForm');
const itemName = document.getElementById('itemName');
const txType = document.getElementById('txType');
const qtyInput = document.getElementById('qty');
const costInput = document.getElementById('cost');
const priceInput = document.getElementById('price');
const txDate = document.getElementById('txDate');
const costLabel = document.getElementById('costLabel');
const sellLabel = document.getElementById('sellLabel');

const txTableBody = document.querySelector('#txTable tbody');
const stockTableBody = document.querySelector('#stockTable tbody');
const totalRevenueEl = document.getElementById('totalRevenue');
const totalExpenseEl = document.getElementById('totalExpense');
const totalCOGSEl = document.getElementById('totalCOGS');
const profitEl = document.getElementById('profit');

const exportBtn = document.getElementById('exportCsv');
const clearAllBtn = document.getElementById('clearAll');
const clearFormBtn = document.getElementById('clearForm');

// Format Money
const formatMoney = v => '৳ ' + Number(v || 0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
const save = () => localStorage.setItem(LS_KEY, JSON.stringify(transactions));

// Date default
if(!txDate.value){ txDate.value = new Date().toISOString().slice(0,10); }

// Toggle input fields
txType.addEventListener('change', ()=>{
  if(txType.value==='purchase'){ costLabel.style.display='block'; sellLabel.style.display='none'; priceInput.required=false; costInput.required=true;}
  else{ costLabel.style.display='none'; sellLabel.style.display='block'; priceInput.required=true; costInput.required=false;}
});

// Add transaction
txForm.addEventListener('submit', e=>{
  e.preventDefault();
  const name = itemName.value.trim();
  const type = txType.value;
  const qty = Number(qtyInput.value);
  const cost = Number(costInput.value || 0);
  const price = Number(priceInput.value || 0);
  const date = txDate.value || new Date().toISOString().slice(0,10);

  if(!name || qty<=0){alert('সঠিক নাম ও পরিমাণ দিন।'); return;}
  if(type==='purchase' && cost<=0){alert('ক্রয় করলে ক্রয় মূল্য দিন'); return;}
  if(type==='sale' && price<=0){alert('বিক্রয় করলে বিক্রয় মূল্য দিন'); return;}

  const tx = {id: Date.now()+Math.floor(Math.random()*999), date, name, type, qty, cost, price, createdAt:new Date().toISOString()};
  transactions.push(tx);
  save();
  txForm.reset();
  txDate.value = new Date().toISOString().slice(0,10);
  txType.dispatchEvent(new Event('change'));
  renderAll();
});

// Delete
function deleteTx(id){
  if(!confirm('এই লেনদেন মুছে ফেলতে চান?')) return;
  transactions = transactions.filter(t=>t.id!==id);
  save();
  renderAll();
}

// CSV export
exportBtn.addEventListener('click',()=>{
  if(transactions.length===0){alert('রেকর্ড নেই।'); return;}
  const header=['id','date','name','type','qty','cost','price','createdAt'];
  const rows = transactions.map(t=>[t.id,t.date,t.name,t.type,t.qty,t.cost,t.price,t.createdAt]);
  const csv=[header,...rows].map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url; a.download=`modi_tx_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// Clear all
clearAllBtn.addEventListener('click',()=>{
  if(!confirm('সব লেনদেন মুছতে চান?')) return;
  transactions=[]; save(); renderAll();
});

clearFormBtn.addEventListener('click',()=>{
  txForm.reset(); txDate.value=new Date().toISOString().slice(0,10); txType.dispatchEvent(new Event('change'));
});

// Compute Summary and Stock
function computeSummaryAndStock(){
  const sorted=[...transactions].sort((a,b)=> new Date(a.createdAt)-new Date(b.createdAt));
  let totalRevenue=0,totalExpense=0,totalCOGS=0;
  const state={};
  for(const t of sorted){
    const n=t.name;
    state[n]=state[n]||{purchasedQty:0,purchasedCostTotal:0,soldQty:0,lastPurchaseCost:0};
    if(t.type==='purchase'){
      state[n].purchasedQty+=t.qty;
      state[n].purchasedCostTotal+=t.qty*t.cost;
      state[n].lastPurchaseCost=t.cost;
      totalExpense+=t.qty*t.cost;
    } else if(t.type==='sale'){
      totalRevenue+=t.qty*t.price;
      const purchasedQty=state[n].purchasedQty;
      const soldSoFar=state[n].soldQty;
      const avgCost=purchasedQty>0?state[n].purchasedCostTotal/purchasedQty:state[n].lastPurchaseCost||0;
      totalCOGS+=t.qty*avgCost;
      state[n].soldQty+=t.qty;
    }
  }
  const stock=[];
  for(const [name,s] of Object.entries(state)){
    const remain=(s.purchasedQty||0)-(s.soldQty||0);
    stock.push({name,remain,lastPurchaseCost:s.lastPurchaseCost||0});
  }
  return {
    totalRevenue:Number(totalRevenue.toFixed(2)),
    totalExpense:Number(totalExpense.toFixed(2)),
    totalCOGS:Number(totalCOGS.toFixed(2)),
    profit:Number((totalRevenue-totalCOGS).toFixed(2)),
    stock
  };
}

// Render all
function renderAll(){
  txTableBody.innerHTML='';
  const rows=[...transactions].sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));
  rows.forEach((t,idx)=>{
    const tr=document.createElement('tr');
    const total=t.type==='purchase'?t.qty*t.cost:t.qty*t.price;
    tr.innerHTML=`<td>${rows.length-idx}</td><td>${t.date}</td><td>${t.name}</td><td>${t.type==='purchase'?'ক্রয়':'বিক্রয়'}</td><td>${t.qty}</td><td>${t.type==='purchase'?formatMoney(t.cost):'-'}</td><td>${t.type==='sale'?formatMoney(t.price):'-'}</td><td>${formatMoney(total)}</td><td><button class="btn small ghost" data-id="${t.id}">মুছুন</button></td>`;
    txTableBody.appendChild(tr);
  });
  txTableBody.querySelectorAll('button[data-id]').forEach(b=>{b.addEventListener('click',()=>deleteTx(Number(b.getAttribute('data-id'))));});
  const summary=computeSummaryAndStock();
  totalRevenueEl.textContent=formatMoney(summary.totalRevenue);
  totalExpenseEl.textContent=formatMoney(summary.totalExpense);
  totalCOGSEl.textContent=formatMoney(summary.totalCOGS);
  profitEl.textContent=formatMoney(summary.profit);
  stockTableBody.innerHTML='';
  if(summary.stock.length===0){ const r=document.createElement('tr'); r.innerHTML=`<td colspan="3" class="muted">কোন পণ্য রেকর্ড নেই</td>`; stockTableBody.appendChild(r);}
  else{summary.stock.sort((a,b)=>b.remain-a.remain).forEach(s=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${s.name}</td><td>${s.remain}</td><td>${formatMoney(s.lastPurchaseCost)}</td>`;stockTableBody.appendChild(tr);});}
}

renderAll();
txType.dispatchEvent(new Event('change'));