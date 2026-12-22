"use strict";
const $=id=>document.getElementById(id);
const todayISO=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const money=n=>"රු. "+Math.round(Number(n)||0).toLocaleString("en-US");
const uid=()=>crypto.randomUUID?crypto.randomUUID():"id-"+Date.now()+"-"+Math.random().toString(36).slice(2);
const seedItems=[
["යකඩ",90,"scrap"],["බැරල්",70,"scrap"],["පොල්කටු",70,"scrap"],["බේසම්",100,"scrap"],["පුටු",170,"scrap"],["කෑන්",50,"scrap"],["මූඩි",150,"scrap"],["චට්ටි",40,"scrap"],["පොත්",35,"scrap"],["මෝටර්",200,"scrap"],["ඇලුමීනියම්",350,"scrap"],["පිටීස්",600,"scrap"],["තඹ",3000,"scrap"],["පිත්තල",1250,"scrap"],["පොඩි බැට්ටි",200,"scrap"],["ලොකු බැට්ටි",250,"scrap"],["බියර් බෝතල්",50,"bottle"],["රා බෝතල්",20,"bottle"],["ගල් භාග / බෝතල්",6,"bottle"],["ලේබල් ගල් බෝතල්",10,"bottle"],["කාල් බෝතල්",2,"bottle"],["කටු බෝතල්",10,"bottle"]
];
const seedBasins=[["රු.210 බේසම්",210],["රු.180 බේසම්",180],["රු.160 බේසම්",160],["රු.130 බේසම්",130],["රු.70 බේසම්",70],["රු.50 කොප්ප",50]];
const freshDB=()=>({version:2,trucks:[1,2,3,4,5].map(n=>({id:"truck-"+n,name:"ලොරි "+n,driver:""})),items:seedItems.map((x,i)=>({id:"item-"+i,name:x[0],price:x[1],category:x[2]})),basins:seedBasins.map((x,i)=>({id:"basin-"+i,name:x[0],price:x[1]})),bills:[],debts:{},debtEvents:[],billPayments:[]});
let recoveryNotice="";
function parseStoredDB(raw){const d=JSON.parse(raw);if(!d||!Array.isArray(d.trucks)||!Array.isArray(d.items)||!Array.isArray(d.bills))throw new Error("Invalid saved data");d.version=2;d.basins=Array.isArray(d.basins)?d.basins:seedBasins.map((x,i)=>({id:"basin-"+i,name:x[0],price:x[1]}));d.debts=d.debts&&typeof d.debts==="object"?d.debts:{};d.debtEvents=Array.isArray(d.debtEvents)?d.debtEvents:[];d.billPayments=Array.isArray(d.billPayments)?d.billPayments:[];return d}
function loadDB(){let primary=null,backup=null;try{primary=localStorage.getItem("wbson_db");if(primary)return parseStoredDB(primary)}catch(e){try{if(primary)localStorage.setItem("wbson_db_corrupt",primary)}catch(_){}}
try{backup=localStorage.getItem("wbson_db_backup");if(backup){const restored=parseStoredDB(backup);try{localStorage.setItem("wbson_db",backup)}catch(_){}recoveryNotice="ප්‍රධාන දත්ත ගොනුවේ දෝෂයක් හඳුනාගෙන ආරක්ෂිත Backup පිටපතෙන් දත්ත නැවත ලබාගත්තා. දැන්ම අලුත් Backup එකක් ගන්න.";return restored}}catch(e){}
if(primary){recoveryNotice="දත්ත ගොනුව කියවීමට නොහැකි වුණා. Backup එකක් නොමැති නිසා නව දත්ත ආරම්භ කර නැහැ. පරණ දත්ත නැවත ලබාගැනීමට පෙර කිසිවක් Save නොකර සහාය ලබාගන්න.";return freshDB()}
return freshDB()}
let db=loadDB();
function persist(){try{const next=JSON.stringify(db),previous=localStorage.getItem("wbson_db");let validPrevious=false;if(previous){try{parseStoredDB(previous);validPrevious=true}catch(_){}}localStorage.setItem("wbson_db",next);if(validPrevious){try{localStorage.setItem("wbson_db_backup",previous)}catch(_){}}else{try{localStorage.setItem("wbson_db_backup",next)}catch(_){}}$("saveStatus").innerHTML="<i></i> සුරැකී ඇත · පෙර Backup ආරක්ෂාව";return true}catch(e){$("saveStatus").textContent="සුරැකීමේ දෝෂය";alert("දුරකථනයේ ඉඩ ප්‍රමාණවත් නැහැ හෝ දත්ත සුරැකීමට නොහැකියි. Browser/App දත්ත මකා නොදමන්න. වහාම Backup එකක් ලබාගැනීමට උත්සාහ කරන්න.");return false}}
function escapeHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function itemOptions(cat){const items=db.items.filter(i=>i.category===cat);return items.length?items.map(i=>'<option value="'+escapeHTML(i.id)+'">'+escapeHTML(i.name)+" — "+money(i.price)+"/kg</option>").join(""):'<option value="">මිල ලැයිස්තුව හිස්</option>'}
function addItemRow(cat,selectedId){const host=$(cat==="bottle"?"bottleRows":"scrapRows"),row=document.createElement("div");row.className="item-row";row.innerHTML='<select class="item-choice" aria-label="බඩු වර්ගය">'+itemOptions(cat)+'</select><input class="qty" type="number" min="0" step="0.01" placeholder="kg" inputmode="decimal" aria-label="කිලෝ ප්‍රමාණය"><span class="row-total">රු. 0</span><button class="remove" type="button" aria-label="ඉවත් කරන්න">×</button>';const select=row.querySelector(".item-choice");if(selectedId&&[...select.options].some(o=>o.value===selectedId))select.value=selectedId;row.dataset.itemId=select.value;const qty=row.querySelector(".qty");qty.addEventListener("input",calculate);select.addEventListener("change",()=>{const chosen=select.value,previous=row.dataset.itemId||chosen;if((+qty.value||0)>0&&chosen!==previous){select.value=previous;const next=addItemRow(cat,chosen);next.querySelector(".qty").focus();}else{row.dataset.itemId=chosen;calculate()}});row.querySelector(".remove").onclick=()=>{row.remove();calculate()};host.append(row);calculate();return row}
function drawBasins(){ $("basinRows").innerHTML=db.basins.map(b=>'<div class="basin-row" data-id="'+escapeHTML(b.id)+'"><span>'+escapeHTML(b.name)+'<br><small>'+money(b.price)+' / එකක්</small></span><input class="basin-qty" type="number" min="0" step="1" value="0" inputmode="numeric" aria-label="'+escapeHTML(b.name)+' ගණන"><strong class="basin-sum">රු. 0</strong></div>').join("");$("basinRows").querySelectorAll("input").forEach(i=>i.addEventListener("input",calculate))}
function truck(){return db.trucks.find(t=>t.id===$("truckSelect").value)}
function outstanding(id){return Math.max(0,Number(db.debts[id]||0))}
function drawTrucks(){const selected=$("truckSelect").value;$("truckSelect").innerHTML=db.trucks.map(t=>'<option value="'+escapeHTML(t.id)+'">'+escapeHTML(t.name)+'</option>').join("");if(db.trucks.some(t=>t.id===selected))$("truckSelect").value=selected;$("filterTruck").innerHTML='<option value="">සියලුම ලොරි</option>'+db.trucks.map(t=>'<option value="'+escapeHTML(t.id)+'">'+escapeHTML(t.name)+'</option>').join("");$("reportTruck").innerHTML='<option value="">සියලුම ලොරි</option>'+db.trucks.map(t=>'<option value="'+escapeHTML(t.id)+'">'+escapeHTML(t.name)+'</option>').join("");$("driverName").value=truck()?.driver||"";$("truckList").innerHTML=db.trucks.map(t=>'<div class="truck-entry"><span><b>'+escapeHTML(t.name)+'</b> · '+escapeHTML(t.driver||"රියදුරු නම ඇතුළත් කර නැත")+'</span><button class="small-btn" data-edit-truck="'+escapeHTML(t.id)+'">සංස්කරණය</button></div>').join("");document.querySelectorAll("[data-edit-truck]").forEach(btn=>btn.onclick=()=>{const t=db.trucks.find(x=>x.id===btn.dataset.editTruck);const name=prompt("වාහන ලියාපදිංචි අංකය",t.name);if(name===null)return;const driver=prompt("රියදුරුගේ නම",t.driver||"");if(driver===null)return;t.name=name.trim()||t.name;t.driver=driver.trim();persist();drawTrucks();drawDebts();renderDashboard();renderHistory()})}
function drawPrices(){ $("priceList").innerHTML=db.items.map(i=>'<div class="price-entry"><span>'+escapeHTML(i.name)+' <small>· '+(i.category==="bottle"?"බෝතල්":"පරණ බඩු")+'</small></span><span><strong>'+money(i.price)+'</strong> <button class="small-btn" data-price="'+escapeHTML(i.id)+'">සංස්කරණය</button></span></div>').join("");document.querySelectorAll("[data-price]").forEach(btn=>btn.onclick=()=>{const i=db.items.find(x=>x.id===btn.dataset.price),name=prompt("බඩු වර්ගයේ නම",i.name);if(name===null)return;const v=prompt(i.name+" — නව කිලෝ මිල",i.price);if(v===null)return;if(!name.trim()||v.trim()===""||!Number.isFinite(+v)||+v<0){alert("නිවැරදි නමක් සහ මිලක් ඇතුළත් කරන්න.");return}i.name=name.trim();i.price=+v;persist();drawPrices();refreshItemOptions();calculate()});$("basinPriceList").innerHTML=db.basins.map(b=>'<div class="price-entry"><span>'+escapeHTML(b.name)+'</span><span><strong>'+money(b.price)+'</strong> <button class="small-btn" data-basin="'+escapeHTML(b.id)+'">මිල වෙනස්</button></span></div>').join("");document.querySelectorAll("[data-basin]").forEach(btn=>btn.onclick=()=>{const b=db.basins.find(x=>x.id===btn.dataset.basin),v=prompt("නව මිල",b.price);if(v===null)return;if(v.trim()===""||!Number.isFinite(+v)||+v<0){alert("නිවැරදි මිලක් ඇතුළත් කරන්න.");return}b.price=+v;persist();drawPrices();drawBasins();calculate()})}
function refreshItemOptions(){for(const [host,cat] of [["scrapRows","scrap"],["bottleRows","bottle"]])$(host).querySelectorAll(".item-choice").forEach(select=>{const old=select.value;select.innerHTML=itemOptions(cat);if([...select.options].some(o=>o.value===old))select.value=old})}
function calculate(){let scrap=0,bottle=0;for(const [host,cat] of [["scrapRows","scrap"],["bottleRows","bottle"]])$(host).querySelectorAll(".item-row").forEach(row=>{const item=db.items.find(i=>i.id===row.querySelector("select").value),qty=Math.max(0,+row.querySelector(".qty").value||0),amount=item?qty*item.price:0;row.querySelector(".row-total").textContent=money(amount);if(cat==="bottle")bottle+=amount;else scrap+=amount});let basin=0; $("basinRows").querySelectorAll(".basin-row").forEach(row=>{const b=db.basins.find(x=>x.id===row.dataset.id),qty=Math.max(0,+row.querySelector("input").value||0),amount=b?qty*b.price:0;row.querySelector(".basin-sum").textContent=money(amount);basin+=amount});const advance=Math.max(0,+$("advance").value||0),hire=Math.max(0,+$("hire").value||0),issued=advance+hire+basin,goodsTotal=scrap+bottle,baseNet=goodsTotal-issued,oldDebt=outstanding(truck()?.id),deduction=Math.max(0,+$("debtDeduction").value||0),maxDeduction=Math.min(Math.max(0,baseNet),oldDebt),finalNet=baseNet-deduction,providedTotal=issued+deduction,paid=Math.max(0,+$("paidAmount").value||0),payable=Math.max(0,finalNet),dueToDriver=Math.max(0,payable-paid);$("scrapTotal").textContent=money(scrap);$("bottleTotal").textContent=money(bottle);$("goodsTotal").textContent=money(goodsTotal);$("advanceTotal").textContent=money(advance);$("hireTotal").textContent=money(hire);$("basinTotal").textContent=money(basin);$("deductionTotal").textContent=money(deduction);$("providedTotal").textContent=money(providedTotal);$("paidTotal").textContent=money(paid);$("remainingTotal").textContent=money(dueToDriver);$("payableHint").textContent=payable>0?"රියදුරුට තව ගෙවිය යුතුයි: "+money(dueToDriver):"රියදුරුට ගෙවිය යුතු මුදලක් නැත";$("settlement").textContent=money(Math.abs(finalNet));$("settlementLabel").textContent=finalNet>0?"අවසන් ගනුදෙනු ශේෂය":finalNet<0?"රියදුරුගෙන් ලැබිය යුතු අවසන් ශේෂය":"අද අවසන් ශේෂය";$("settlementHint").textContent=finalNet>0?"රියදුරුට ගෙවිය යුතු මුදල":finalNet<0?"රියදුරු ව්‍යාපාරයට ගෙවිය යුතුයි":"ගනුදෙනුව සමබරයි";$("debtHint").textContent="රියදුරුගේ පැරණි ණය: "+money(oldDebt)+" · අද අඩු කළ හැකි උපරිමය: "+money(maxDeduction);$("debtDeduction").max=String(maxDeduction);return{scrap,bottle,goodsTotal,basin,advance,hire,issued,providedTotal,baseNet,deduction,finalNet,oldDebt,maxDeduction,paid,dueToDriver}}
function addDebtEvent(truckId,truckName,driver,type,amount,balanceAfter,billId,note){db.debtEvents.unshift({id:uid(),truckId,truckName,driver,type,amount,balanceAfter,billId:billId||null,note:note||"",createdAt:new Date().toISOString()})}
function resetBillForm(){ $("advance").value=0;$("hire").value=2500;$("debtDeduction").value=0;$("debtDeduction").max="0";$("paidAmount").value=0;$("billNote").value="";$("scrapRows").innerHTML="";$("bottleRows").innerHTML="";addItemRow("scrap");addItemRow("bottle");drawBasins();calculate()}
function saveBill(){const t=truck();if(!t){alert("මුලින් ලොරියක් එක් කරන්න.");return}const date=$("billDate").value;if(!date){alert("බිල් දිනය තෝරන්න.");return}if(db.bills.some(b=>b.date===date&&b.truckId===t.id)){alert("මෙම ලොරියට මෙම දිනයේ බිල්පතක් දැනටමත් තිබෙනවා. එක් ලොරියකට දිනකට එක් බිල්පතක් පමණක් සුරැකිය හැකියි.");return}const totals=calculate();if(totals.deduction>totals.maxDeduction){alert("පරණ ණයෙන් අඩු කරන මුදල "+money(totals.maxDeduction)+" ට වඩා වැඩි විය නොහැකියි. අද රියදුරුට ගෙවිය යුතු මුදල සහ පරණ ණය පරීක්ෂා කරන්න.");return}if(totals.paid>Math.max(0,totals.finalNet)){alert("අද රියදුරුට ගෙවූ මුදල, රියදුරුට ගෙවිය යුතු මුදලට වඩා වැඩි විය නොහැකියි.");return}const lines=[];for(const [host,cat] of [["scrapRows","scrap"],["bottleRows","bottle"]])$(host).querySelectorAll(".item-row").forEach(row=>{const item=db.items.find(i=>i.id===row.querySelector("select").value),qty=+row.querySelector(".qty").value||0;if(item&&qty>0)lines.push({name:item.name,category:cat,qty,unit:"kg",price:item.price,amount:qty*item.price})});const basinLines=[];$("basinRows").querySelectorAll(".basin-row").forEach(row=>{const b=db.basins.find(x=>x.id===row.dataset.id),qty=+row.querySelector("input").value||0;if(b&&qty>0)basinLines.push({name:b.name,qty,price:b.price,amount:qty*b.price})});if(!lines.length){alert("බිල්පතට අවම වශයෙන් එක් බඩු වර්ගයක කිලෝ ප්‍රමාණයක් ඇතුළත් කරන්න.");return}const bill={id:uid(),date,truckId:t.id,truckName:t.name,driver:t.driver||"",advance:totals.advance,hire:totals.hire,basinLines,lines,debtDeduction:totals.deduction,paidAmount:totals.paid,dueToDriver:totals.dueToDriver,paymentStatus:totals.finalNet<0?"driver_owes":totals.finalNet===0?"balanced":totals.dueToDriver<=0?"paid":totals.paid>0?"partial":"pending",paymentEvents:totals.paid>0?[{id:uid(),amount:totals.paid,createdAt:new Date().toISOString(),note:"බිල්පත සුරකින විට ගෙවූ මුදල"}]:[],note:$("billNote").value.trim(),totals:{...totals},createdAt:new Date().toISOString()};db.bills.push(bill);if(totals.paid>0)db.billPayments.push({...bill.paymentEvents[0],billId:bill.id,truckId:t.id,truckName:t.name,driver:t.driver,balanceAfter:totals.dueToDriver});if(totals.baseNet<0){const added=Math.abs(totals.baseNet);db.debts[t.id]=outstanding(t.id)+added;addDebtEvent(t.id,t.name,t.driver,"bill_debt",added,db.debts[t.id],bill.id,"දෛනික බිල්පතෙන් ඇති වූ ණය")}if(totals.deduction>0){db.debts[t.id]=Math.max(0,outstanding(t.id)-totals.deduction);addDebtEvent(t.id,t.name,t.driver,"bill_deduction",totals.deduction,db.debts[t.id],bill.id,"දෛනික බිල්පතෙන් අඩු කළ පරණ ණය")}if(!persist())return;renderDashboard();renderHistory();drawDebts();alert("බිල්පත සාර්ථකව සුරැකුණා.");resetBillForm()}
function renderHistory(){const date=$("filterDate").value,truckId=$("filterTruck").value,rows=[...db.bills].filter(b=>(!date||b.date===date)&&(!truckId||b.truckId===truckId)).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));$("historyList").innerHTML=rows.length?rows.map(b=>{const due=Number(b.dueToDriver??Math.max(0,b.totals.finalNet||0));const status=b.totals.finalNet<0?"රියදුරුගෙන් අයකරගත යුතු":b.totals.finalNet===0?"ගනුදෙනුව සමබරයි":due<=0?"සම්පූර්ණයෙන් ගෙවා ඇත":(Number(b.paidAmount||0)>0?"කොටසක් ගෙවා ඇත":"ගෙවීමට ඇත");return '<article class="history-card"><div class="history-top"><b>'+escapeHTML(b.truckName)+' · '+escapeHTML(b.driver||"රියදුරු නම නැත")+'</b><time>'+escapeHTML(b.date)+'</time></div><div class="history-meta">බඩු වර්ග '+b.lines.length+' · අත්තිකාරම් '+money(b.advance)+' · ලොරි කුලිය '+money(b.hire)+'</div><div class="history-value">'+(b.totals.finalNet>=0?"රියදුරුට ගෙවිය යුතු":"රියදුරුගෙන් ලැබිය යුතු")+": "+money(Math.abs(b.totals.finalNet))+'</div><div class="history-meta">ගෙවීම් තත්ත්වය: '+status+' · ගෙවා ඇති '+money(b.paidAmount||0)+' · ඉතිරි '+money(due)+'</div><div class="card-actions"><button class="small-btn" data-view="'+b.id+'">බිල බලන්න</button><button class="small-btn" data-share-text="'+b.id+'">WhatsApp - සාමාන්‍ය බිල</button><button class="small-btn" data-share-pdf="'+b.id+'">WhatsApp - PDF බිල</button><button class="small-btn" data-print="'+b.id+'">Print කරන්න</button><button class="small-btn" data-billpay="'+b.id+'" '+(due<=0?'disabled':'')+'>ගෙවීමක් එක් කරන්න</button></div></article>'}).join(""):'<div class="empty-state">මෙම සෙවුමට අදාළ බිල්පත් නැහැ.</div>';document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>showBill(db.bills.find(x=>x.id===b.dataset.view)));document.querySelectorAll("[data-print]").forEach(b=>b.onclick=()=>printBill(db.bills.find(x=>x.id===b.dataset.print)));document.querySelectorAll("[data-share-text]").forEach(b=>b.onclick=()=>shareBillText(db.bills.find(x=>x.id===b.dataset.shareText)));document.querySelectorAll("[data-share-pdf]").forEach(b=>b.onclick=()=>shareBillPdf(db.bills.find(x=>x.id===b.dataset.sharePdf)));document.querySelectorAll("[data-billpay]").forEach(b=>b.onclick=()=>recordBillPayment(b.dataset.billpay))}

function billHTML(b){const scrapRows=b.lines.filter(x=>x.category==="scrap").map(x=>'<tr><td>'+escapeHTML(x.name)+'</td><td class="num">'+Number(x.qty).toLocaleString("en-US")+' kg</td><td class="num">'+money(x.amount)+'</td></tr>').join("");const bottleRows=b.lines.filter(x=>x.category==="bottle").map(x=>'<tr><td>'+escapeHTML(x.name)+'</td><td class="num">'+Number(x.qty).toLocaleString("en-US")+' kg</td><td class="num">'+money(x.amount)+'</td></tr>').join("");const basinRows=b.basinLines.map(x=>'<tr><td>'+escapeHTML(x.name)+'</td><td class="num">'+x.qty+'</td><td class="num">'+money(x.amount)+'</td></tr>').join("");const paymentRows=(b.paymentEvents||[]).map(x=>'<tr><td>'+new Date(x.createdAt).toLocaleString("si-LK")+'</td><td class="num">'+money(x.amount)+'</td></tr>').join("");const tableHead='<thead><tr><th>බඩු වර්ගය</th><th class="num">ප්‍රමාණය</th><th class="num">මුදල</th></tr></thead>';const t=b.totals;return '<!doctype html><html lang="si"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>W. BANDARA & SON - '+escapeHTML(b.date)+'</title><style>@page{size:A4;margin:15mm}*{box-sizing:border-box}body{font:13px Arial,"Noto Sans Sinhala",sans-serif;color:#20372d;margin:0}.paper{max-width:780px;margin:0 auto;padding:28px}.head{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #183f30;padding-bottom:17px}.brand{font-size:21px;font-weight:800;letter-spacing:1px;color:#163d2e}.tag{font-size:9px;letter-spacing:2px;color:#87968b;margin-top:5px}.billlabel{text-align:right;color:#4e6c5a;font-size:12px}.billlabel b{display:block;font-size:17px;color:#183f30;margin-bottom:5px}.meta{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;background:#f2f6f2;padding:13px;margin:18px 0}.meta span{display:block;color:#7b8a80;font-size:10px;margin-bottom:4px}.meta b{font-size:12px}.section{margin:18px 0}.section h3{font-size:12px;color:#24543b;border-bottom:1px solid #dfe8e0;padding-bottom:8px}table{width:100%;border-collapse:collapse;font-size:11px}th{text-align:left;background:#f0f5f0;color:#607366;padding:9px}td{padding:9px;border-bottom:1px solid #e9eee9}.num{text-align:right;white-space:nowrap}.totals{width:320px;margin:18px 0 0 auto}.totals div{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #edf1ed}.totals .gap{height:12px;padding:0;border:0}.contact{font-size:10px;color:#4e6c5a;margin-top:7px}.grand{margin-top:9px;padding:13px!important;background:#173e30;color:#fff;font-size:16px;font-weight:bold;border-radius:6px}.grand span{color:#fff}.status{text-align:right;font-weight:bold;color:#28573e;margin-top:10px}.note{margin-top:18px;padding:12px;background:#f7f8f6;font-size:11px}.sign{display:flex;justify-content:space-between;margin-top:60px;font-size:10px;color:#64776a}.sign span{border-top:1px solid #aab8ae;width:40%;padding-top:8px;text-align:center}.footer{text-align:center;color:#93a097;font-size:9px;margin-top:25px}@media print{.paper{padding:0}}</style></head><body><main class="paper"><header class="head"><div><div class="brand">W. BANDARA & SON</div><div class="tag">IRON & SCRAP BUSINESS</div><div class="contact">දුරකථන: 0779922891</div></div><div class="billlabel"><b>දෛනික මිලදී ගැනීමේ බිල්පත</b>DAILY PURCHASE BILL</div></header><div class="meta"><div><span>බිල් දිනය</span><b>'+escapeHTML(b.date)+'</b></div><div><span>ලොරි අංකය</span><b>'+escapeHTML(b.truckName)+'</b></div><div><span>රියදුරු</span><b>'+escapeHTML(b.driver||"—")+'</b></div></div><section class="section"><h3>පරණ බඩු මිලදී ගැනීම</h3><table>'+tableHead+'<tbody>'+(scrapRows||'<tr><td colspan="4">පරණ බඩු නැත</td></tr>')+'</tbody></table></section><section class="section"><h3>බෝතල් මිලදී ගැනීම</h3><table>'+tableHead+'<tbody>'+(bottleRows||'<tr><td colspan="4">බෝතල් නැත</td></tr>')+'</tbody></table></section><section class="section"><h3>රියදුරුට ලබාදුන් බේසම් / කොප්ප</h3><table><thead><tr><th>වර්ගය</th><th class="num">ගණන</th><th class="num">මුදල</th></tr></thead><tbody>'+(basinRows||'<tr><td colspan="3">බේසම් / කොප්ප ලබාදී නැත</td></tr>')+'</tbody></table></section><section class="totals"><div><span>පරණ බඩු එකතුව</span><b>'+money(t.scrap)+'</b></div><div><span>බෝතල් එකතුව</span><b>'+money(t.bottle)+'</b></div><div class="grand"><span>පරණ බඩුවල මුළු එකතුව</span><b>'+money(t.goodsTotal??((t.scrap||0)+(t.bottle||0)))+'</b></div><div class="gap"></div><div><span>අත්තිකාරම්</span><b>'+money(b.advance)+'</b></div><div><span>ලොරි කුලිය</span><b>'+money(b.hire)+'</b></div><div><span>බේසම් / කොප්ප</span><b>'+money(t.basin)+'</b></div><div><span>පරණ ණයෙන් අඩු කළ මුදල</span><b>'+money(b.debtDeduction)+'</b></div><div class="grand"><span>ලබාදුන් මුළු මුදල</span><b>'+money(t.providedTotal??((b.advance||0)+(b.hire||0)+(t.basin||0)+(b.debtDeduction||0)))+'</b></div><div class="gap"></div><div><span>රියදුරුට ගෙවූ මුදල</span><b>'+money(b.paidAmount||0)+'</b></div><div><span>රියදුරුට ඉතිරි ගෙවීම</span><b>'+money(b.dueToDriver??Math.max(0,t.finalNet-(b.paidAmount||0)))+'</b></div><div class="grand"><span>අවසන් ගනුදෙනු ශේෂය</span><b>'+money(Math.abs(t.finalNet))+'</b></div></section>'+(paymentRows?'<section class="section"><h3>රියදුරුට කළ ගෙවීම් ඉතිහාසය</h3><table><thead><tr><th>දිනය / වේලාව</th><th class="num">ගෙවූ මුදල</th></tr></thead><tbody>'+paymentRows+'</tbody></table></section>':"") + '<div class="status">'+(t.finalNet>0?"ව්‍යාපාරයෙන් රියදුරුට ගෙවිය යුතුයි":t.finalNet<0?"රියදුරුගෙන් ව්‍යාපාරයට ලැබිය යුතුයි":"අද ගනුදෙනුව සමබරයි")+'</div>'+(b.note?'<div class="note"><b>සටහන:</b> '+escapeHTML(b.note)+'</div>':"")+'<div class="sign"><span>රියදුරුගේ අත්සන</span><span>භාරගත් අයගේ අත්සන</span></div><div class="footer">W. BANDARA & SON · ස්තුතියි</div></main></body></html>'}
function recordBillPayment(id){const b=db.bills.find(x=>x.id===id);if(!b)return;const due=Math.max(0,Number(b.dueToDriver??Math.max(0,b.totals.finalNet||0)));if(due<=0)return;const val=prompt(b.truckName+" — රියදුරුට ඉතිරි ගෙවීම "+money(due)+"\nඅද ගෙවන මුදල ඇතුළත් කරන්න",String(due));if(val===null)return;if(val.trim()===""||!Number.isFinite(+val)||+val<=0||+val>due){alert("ගෙවීම ධන මුදලක් විය යුතු අතර ඉතිරි මුදල "+money(due)+" ඉක්මවිය නොහැකියි.");return}const amount=+val;b.paidAmount=(Number(b.paidAmount)||0)+amount;b.dueToDriver=Math.max(0,due-amount);b.paymentStatus=b.dueToDriver<=0?"paid":"partial";b.paymentEvents=Array.isArray(b.paymentEvents)?b.paymentEvents:[];const event={id:uid(),billId:b.id,truckId:b.truckId,truckName:b.truckName,driver:b.driver,amount,createdAt:new Date().toISOString(),balanceAfter:b.dueToDriver};b.paymentEvents.push(event);db.billPayments.push(event);if(persist()){renderHistory();renderDashboard();renderReports();alert("රියදුරු ගෙවීම සටහන් කළා. ඉතිරි මුදල "+money(b.dueToDriver))}}
function billMessage(b){const t=b.totals,scrap=b.lines.filter(x=>x.category==="scrap").map(x=>x.name+" — "+x.qty+" kg = "+money(x.amount)),bottles=b.lines.filter(x=>x.category==="bottle").map(x=>x.name+" — "+x.qty+" kg = "+money(x.amount)),goodsTotal=t.goodsTotal??((t.scrap||0)+(t.bottle||0)),providedTotal=t.providedTotal??((b.advance||0)+(b.hire||0)+(t.basin||0)+(b.debtDeduction||0)),remaining=b.dueToDriver??Math.max(0,t.finalNet-(b.paidAmount||0));return ["W. BANDARA & SON","දෛනික බිල්පත","දුරකථන: 0779922891","දිනය: "+b.date,"ලොරිය: "+b.truckName,"රියදුරු: "+(b.driver||"-"),"","පරණ බඩු",(scrap.length?scrap:["නැත"]).join("\n"),"","බෝතල්",(bottles.length?bottles:["නැත"]).join("\n"),"","පරණ බඩු එකතුව: "+money(t.scrap),"බෝතල් එකතුව: "+money(t.bottle),"පරණ බඩුවල මුළු එකතුව: "+money(goodsTotal),"","අත්තිකාරම්: "+money(b.advance),"ලොරි කුලිය: "+money(b.hire),"බේසම් / කොප්ප: "+money(t.basin),"පරණ ණයෙන් අඩු කළ මුදල: "+money(b.debtDeduction),"ලබාදුන් මුළු මුදල: "+money(providedTotal),"","රියදුරුට ගෙවූ මුදල: "+money(b.paidAmount||0),"රියදුරුට ඉතිරි ගෙවීම: "+money(remaining),"","අවසන් ගනුදෙනු ශේෂය: "+money(Math.abs(t.finalNet)),t.finalNet>0?"රියදුරුට ගෙවිය යුතුයි":t.finalNet<0?"රියදුරුගෙන් ව්‍යාපාරයට ලැබිය යුතුයි":"ගනුදෙනුව සමබරයි",b.note?"සටහන: "+b.note:""].join("\n")}
function openWhatsAppText(message){const url="https://api.whatsapp.com/send?text="+encodeURIComponent(message);const link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener";document.body.appendChild(link);link.click();link.remove()}
function shareBillText(b){if(!b)return;openWhatsAppText(billMessage(b))}
async function loadPdfLibrary(){if(window.html2pdf)return true;return new Promise(resolve=>{const script=document.createElement("script");script.src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.2/html2pdf.bundle.min.js";script.onload=()=>resolve(!!window.html2pdf);script.onerror=()=>resolve(false);document.head.appendChild(script)})}
async function shareBillPdf(b){if(!b)return;const message=billMessage(b);let holder=null;try{if(!(await loadPdfLibrary()))throw new Error("PDF library unavailable");const parsed=new DOMParser().parseFromString(billHTML(b),"text/html"),paper=parsed.querySelector(".paper");if(!paper)throw new Error("Bill content unavailable");holder=document.createElement("div");holder.style.cssText="position:fixed;left:-12000px;top:0;width:794px;background:#fff";holder.appendChild(document.importNode(paper,true));document.body.appendChild(holder);const blob=await html2pdf().set({margin:8,filename:"W-BANDARA-Bill-"+b.date+".pdf",image:{type:"jpeg",quality:.96},html2canvas:{scale:2,useCORS:true},jsPDF:{unit:"mm",format:"a4",orientation:"portrait"}}).from(holder.querySelector(".paper")).outputPdf("blob");holder.remove();holder=null;const file=new File([blob],"W-BANDARA-Bill-"+b.date+".pdf",{type:"application/pdf"});if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({title:"W. BANDARA & SON බිල්පත",text:message,files:[file]});return}const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);alert("PDF එක Download කළා. දැන් WhatsApp විවෘත වේ. එහි Attach → Document තෝරා Download කළ PDF එක යවන්න.");openWhatsAppText(message)}catch(e){if(holder)holder.remove();if(e&&e.name==="AbortError")return;console.error("PDF share failed",e);alert("PDF සකස් කිරීමට නොහැකි වුණා. අන්තර්ජාල සම්බන්ධතාවය පරීක්ෂා කර නැවත උත්සාහ කරන්න.");}}
function showBill(b){if(!b)return;const modal=$("billModal"),frame=$("billPreviewFrame");frame.srcdoc=billHTML(b);modal.classList.remove("hidden");$("billModalClose").onclick=()=>{modal.classList.add("hidden");frame.srcdoc=""};$("billModalPrint").onclick=()=>{try{frame.contentWindow.focus();frame.contentWindow.print()}catch(e){alert("මෙම App එකේ Print පහසුකම නොමැති නම් Browser මෙනුවෙන් Print / Save as PDF තෝරන්න.")}}}
function printBill(b){if(!b)return;const modal=$("billModal"),frame=$("billPreviewFrame");modal.classList.remove("hidden");frame.onload=()=>{setTimeout(()=>{try{frame.contentWindow.focus();frame.contentWindow.print()}catch(e){alert("Print පහසුකම නොමැති නම් බිල්පතේ ඉහළ ඇති Print බොත්තම හෝ Browser මෙනුව භාවිත කරන්න.")}},350)};frame.srcdoc=billHTML(b)}

function drawDebts(){const entries=db.trucks.map(t=>({t,balance:outstanding(t.id)}));$("ledgerTotal").textContent=money(entries.reduce((s,x)=>s+x.balance,0));$("debtList").innerHTML=entries.map(({t,balance})=>'<article class="debt-card"><div><b>'+escapeHTML(t.name)+' · '+escapeHTML(t.driver||"රියදුරු නම නැත")+'</b><small>ණය ශේෂය · '+money(balance)+'</small></div><div><div class="debt-amount">'+money(balance)+'</div><button class="small-btn" data-payment="'+escapeHTML(t.id)+'" '+(balance<=0?'disabled':'')+'>ගෙවීමක්</button><button class="small-btn" data-adddebt="'+escapeHTML(t.id)+'">ණයක් එක් කරන්න</button></div></article>').join("");document.querySelectorAll("[data-payment]").forEach(btn=>btn.onclick=()=>recordPayment(btn.dataset.payment));document.querySelectorAll("[data-adddebt]").forEach(btn=>btn.onclick=()=>recordOpeningDebt(btn.dataset.adddebt));const events=db.debtEvents.slice(0,60);$("debtEvents").innerHTML=events.length?events.map(e=>'<div class="event-row"><div><b>'+escapeHTML(e.truckName)+' · '+escapeHTML(e.driver||"රියදුරු")+'</b><small>'+new Date(e.createdAt).toLocaleString("si-LK")+' · '+escapeHTML(e.note||"")+'</small></div><span class="event-amount">'+(e.type==="payment"||e.type==="bill_deduction"?"− ":"+ ")+money(e.amount)+'<br><small>ඉතිරි '+money(e.balanceAfter)+'</small></span></div>').join(""):'<div class="empty-state">තවම ණය ගනුදෙනු සටහන් වී නැහැ.</div>'}
function recordOpeningDebt(id){const t=db.trucks.find(x=>x.id===id);if(!t)return;const val=prompt(t.name+" — කලින් සිට පවතින ණය මුදල (රු.) ඇතුළත් කරන්න","");if(val===null)return;if(val.trim()===""||!Number.isFinite(+val)||+val<=0){alert("නිවැරදි ධන මුදලක් ඇතුළත් කරන්න.");return}const amount=+val;db.debts[id]=outstanding(id)+amount;addDebtEvent(id,t.name,t.driver,"opening_debt",amount,db.debts[id],null,"පෙර සිට පැවති ණය ශේෂය ඇතුළත් කිරීම");if(persist()){drawDebts();renderDashboard();alert("පැරණි ණය ශේෂය ඇතුළත් කළා.")}}
function recordPayment(id){const t=db.trucks.find(x=>x.id===id),balance=outstanding(id);if(!t||balance<=0)return;const val=prompt(t.name+" — දැනට ණය "+money(balance)+"\nඅද ලැබුණු මුදල ඇතුළත් කරන්න",String(balance));if(val===null)return;if(val.trim()===""||!Number.isFinite(+val)||+val<=0||+val>balance){alert("ගෙවීම ධන මුදලක් විය යුතු අතර ණය ශේෂය "+money(balance)+" ඉක්මවිය නොහැකියි.");return}const amount=+val;db.debts[id]=balance-amount;addDebtEvent(id,t.name,t.driver,"payment",amount,db.debts[id],null,"රියදුරුගෙන් ලැබුණු ණය ගෙවීම");if(persist()){drawDebts();renderDashboard();alert("ණය ගෙවීම සටහන් කළා. ඉතිරි ණය "+money(db.debts[id]))}}
function renderDashboard(){const day=todayISO(),bills=db.bills.filter(b=>b.date===day);$("billCount").textContent=bills.length;$("purchaseTotal").textContent=money(bills.reduce((s,b)=>s+(b.totals.scrap||0)+(b.totals.bottle||0),0));$("debtTotal").textContent=money(db.trucks.reduce((s,t)=>s+outstanding(t.id),0))}
function renderReports(){const month=$("reportMonth").value,truckId=$("reportTruck").value;const rows=db.bills.filter(b=>(!month||b.date.startsWith(month))&&(!truckId||b.truckId===truckId));const sum=(fn)=>rows.reduce((v,b)=>v+(Number(fn(b))||0),0);const purchases=sum(b=>(b.totals.scrap||0)+(b.totals.bottle||0)),advances=sum(b=>b.advance),hire=sum(b=>b.hire),basins=sum(b=>b.totals.basin||0),deductions=sum(b=>b.debtDeduction||0),payable=sum(b=>Math.max(0,b.totals.finalNet||0)),newDebt=sum(b=>Math.max(0,-(b.totals.baseNet||0)));$("reportSummary").innerHTML=[["බිල්පත්",rows.length],["මිලදීගැනීම්",money(purchases)],["අත්තිකාරම්",money(advances)],["ලොරි කුලිය",money(hire)],["බේසම් / කොප්ප",money(basins)],["රියදුරුට ගෙවිය යුතු (මුළු)",money(payable)],["අලුතින් ඇති වූ ණය",money(newDebt)],["පරණ ණයෙන් අඩු කළ",money(deductions)],["රියදුරුට ගෙවා ඇති",money(sum(b=>b.paidAmount||0))],["රියදුරුට ඉතිරි ගෙවීම්",money(sum(b=>b.dueToDriver??Math.max(0,b.totals.finalNet||0)))]].map(x=>'<div class="report-metric"><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join("");const groups=db.trucks.filter(t=>!truckId||t.id===truckId).map(t=>{const bs=rows.filter(b=>b.truckId===t.id);return{t,bs,purchase:bs.reduce((n,b)=>n+(b.totals.scrap||0)+(b.totals.bottle||0),0),advance:bs.reduce((n,b)=>n+b.advance,0),hire:bs.reduce((n,b)=>n+b.hire,0),basin:bs.reduce((n,b)=>n+(b.totals.basin||0),0),payable:bs.reduce((n,b)=>n+Math.max(0,b.totals.finalNet||0),0),debt:bs.reduce((n,b)=>n+Math.max(0,-(b.totals.baseNet||0)),0),paid:bs.reduce((n,b)=>n+(b.paidAmount||0),0),due:bs.reduce((n,b)=>n+(b.dueToDriver??Math.max(0,b.totals.finalNet||0)),0)}});$("reportTable").innerHTML=groups.length?'<div class="report-table-scroll"><table class="report-table"><thead><tr><th>ලොරිය / රියදුරු</th><th>බිල්</th><th>මිලදීගැනීම්</th><th>අත්තිකාරම්</th><th>කුලිය</th><th>බේසම්</th><th>ගෙවිය යුතු</th><th>ගෙවූ</th><th>ඉතිරි ගෙවීම්</th><th>අලුත් ණය</th></tr></thead><tbody>'+groups.map(g=>'<tr><td><b>'+escapeHTML(g.t.name)+'</b><small>'+escapeHTML(g.t.driver||"—")+'</small></td><td>'+g.bs.length+'</td><td>'+money(g.purchase)+'</td><td>'+money(g.advance)+'</td><td>'+money(g.hire)+'</td><td>'+money(g.basin)+'</td><td>'+money(g.payable)+'</td><td>'+money(g.paid)+'</td><td>'+money(g.due)+'</td><td>'+money(g.debt)+'</td></tr>').join("")+'</tbody></table></div>':'<div class="empty-state">මෙම කාලයට වාර්තා නැහැ.</div>'}
function switchTab(tab){document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));["bill","history","debts","reports","manage","ai"].forEach(k=>$(k+"Panel").classList.toggle("hidden",k!==tab));if(tab==="history")renderHistory();if(tab==="debts")drawDebts();if(tab==="reports")renderReports();if(tab==="manage"){drawTrucks();drawPrices()}if(tab==="ai")$("aiInput").focus()}
function exportBackup(){const blob=new Blob([JSON.stringify({app:"W-BANDARA-SON",exportedAt:new Date().toISOString(),data:db},null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="W-BANDARA-SON-backup-"+todayISO()+".json";a.click();URL.revokeObjectURL(url)}
function importBackup(file){const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(reader.result),incoming=parsed.data||parsed;if(!Array.isArray(incoming.trucks)||!Array.isArray(incoming.items)||!Array.isArray(incoming.bills)||!incoming.debts||!Array.isArray(incoming.debtEvents))throw new Error("Invalid backup");if(!confirm("Backup එකේ දත්ත දැනට ඇති සියලුම දත්ත වෙනුවට යොදන්නද? පළමුව දැනට ඇති දත්ත Backup කරගන්න."))return;db={version:2,...incoming};db.billPayments=Array.isArray(db.billPayments)?db.billPayments:[];if(persist()){drawTrucks();drawBasins();drawPrices();renderDashboard();renderHistory();drawDebts();alert("Backup දත්ත සාර්ථකව ඇතුළත් කළා.")}}catch(e){alert("මෙය වලංගු W. BANDARA & SON Backup ගොනුවක් නොවේ.")}};reader.readAsText(file)}

const AI_ENDPOINT="https://wbson-ai.aroshadilhara7.workers.dev/chat";
const TTS_ENDPOINT="https://wbson-tts.aroshadilhara7.workers.dev/generate";
let aiHistory=[];
let aiBillMode=false,aiBillCollecting=false,aiSpeakEnabled=false,aiVoiceCallMode=false,aiVoiceBusy=false,aiRecognition=null;
function preferredSinhalaVoice(){
 if(!("speechSynthesis"in window))return null;
 const voices=window.speechSynthesis.getVoices()||[];
 const si=voices.filter(v=>/^si(?:-|$)/i.test(v.lang||""));
 const female=si.find(v=>/female|woman|girl|samantha|zira|heera|priya|kavya/i.test(v.name||""));
 return female||si[0]||null;
}
function stopAIListening(){if(aiRecognition){try{aiRecognition.onend=null;aiRecognition.stop()}catch(_){}aiRecognition=null}}
function startAIListening(){
 if(!aiVoiceCallMode||aiVoiceBusy||document.hidden)return;
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R){addAIMessage("මේ App/Browser එකේ ස්වයංක්‍රීය හඬ හඳුනාගැනීම සහාය නැහැ. Chrome භාවිතා කරලා බලන්න.","assistant");stopAIVoiceCall();return}
 stopAIListening();const r=new R();aiRecognition=r;r.lang="si-LK";r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
 r.onresult=e=>{const spoken=String(e.results?.[e.results.length-1]?.[0]?.transcript||"").trim();if(!spoken)return;aiVoiceBusy=true;stopAIListening();$("aiInput").value=spoken;sendAIMessage({preventDefault(){}})};
 r.onerror=e=>{if(e.error==="not-allowed"||e.error==="service-not-allowed"){addAIMessage("මයික්‍රෆෝන අවසරය ලබා දෙන්න. එවිට කතාබහ ආරම්භ කරන්න පුළුවන්.","assistant");stopAIVoiceCall()}else if(e.error!=="no-speech"&&e.error!=="aborted")addAIMessage("හඬ අහගැනීමේ ගැටලුවක්: "+e.error,"assistant")};
 r.onend=()=>{if(aiRecognition===r)aiRecognition=null;if(aiVoiceCallMode&&!aiVoiceBusy)setTimeout(startAIListening,450)};
 try{r.start()}catch(e){if(aiRecognition===r)aiRecognition=null;if(aiVoiceCallMode){addAIMessage("මයික්‍රෆෝනය ආරම්භ කළ නොහැකියි. අවසර පරීක්ෂා කරන්න.","assistant");stopAIVoiceCall()}}
}
let aiVoiceAudio=null,aiVoiceObjectUrl=null,aiSpeakSequence=0;
function stopAIAudio(){
 aiSpeakSequence++;
 if(aiVoiceAudio){aiVoiceAudio.pause();aiVoiceAudio.removeAttribute("src");aiVoiceAudio.load();aiVoiceAudio=null}
 if(aiVoiceObjectUrl){URL.revokeObjectURL(aiVoiceObjectUrl);aiVoiceObjectUrl=null}
}
function speakAIFallback(text,onDone,sequence){
 if(sequence!==aiSpeakSequence)return;
 if(!("speechSynthesis"in window)){if(onDone)onDone();return}
 const u=new SpeechSynthesisUtterance(String(text||""));u.lang="si-LK";u.rate=.9;u.pitch=1.08;
 const voice=preferredSinhalaVoice();if(voice)u.voice=voice;
 let finished=false;
 const done=()=>{if(finished||sequence!==aiSpeakSequence)return;finished=true;if(onDone)onDone()};
 u.onend=done;u.onerror=done;window.speechSynthesis.speak(u);
}
async function speakAI(text,onDone){
 if(!aiVoiceCallMode&&!aiSpeakEnabled){if(onDone)onDone();return}
 const sequence=++aiSpeakSequence;
 if("speechSynthesis"in window)window.speechSynthesis.cancel();
 if(aiVoiceAudio){aiVoiceAudio.pause();aiVoiceAudio=null}
 if(aiVoiceObjectUrl){URL.revokeObjectURL(aiVoiceObjectUrl);aiVoiceObjectUrl=null}
 try{
  const voice=$("aiVoiceSelect")?.value==="F2"?"F2":"F1";
  const response=await fetch(TTS_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:String(text||""),voice})});
  if(!response.ok){let detail="";try{const e=await response.json();detail=e.error||""}catch(_){}throw new Error(detail||"TTS server "+response.status)}
  const blob=await response.blob();
  if(!blob.size)throw new Error("හිස් හඬ ගොනුවක් ලැබුණා.");
  if(sequence!==aiSpeakSequence)return;
  const audio=new Audio(URL.createObjectURL(blob));
  aiVoiceAudio=audio;aiVoiceObjectUrl=audio.src;
  let finished=false;
  const done=()=>{if(finished||sequence!==aiSpeakSequence)return;finished=true;if(aiVoiceObjectUrl){URL.revokeObjectURL(aiVoiceObjectUrl);aiVoiceObjectUrl=null}aiVoiceAudio=null;if(onDone)onDone()};
  audio.onended=done;
  audio.onerror=()=>{if(sequence!==aiSpeakSequence)return;addAIMessage("නව සිංහල හඬ ධාවනය කළ නොහැකි වුණා. දුරකථනයේ සාමාන්‍ය හඬ භාවිතා කරනවා.","assistant");stopAIAudio();speakAIFallback(text,onDone,aiSpeakSequence)};
  await audio.play();
 }catch(error){
  if(sequence!==aiSpeakSequence)return;
  addAIMessage("SinhalaVITS හඬ සම්බන්ධතාවයේ ගැටලුවක්. සාමාන්‍ය හඬ භාවිතා කරනවා.","assistant");
  speakAIFallback(text,onDone,sequence);
 }
}
function stopAIVoiceCall(){
 aiVoiceCallMode=false;aiVoiceBusy=false;stopAIListening();if("speechSynthesis"in window)window.speechSynthesis.cancel();stopAIAudio();
 const b=$("aiVoiceCall");if(b){b.classList.remove("active");b.textContent="📞 AI එක්ක කතා කරන්න"}
}
function toggleAIVoiceCall(){
 if(aiVoiceCallMode){stopAIVoiceCall();addAIMessage("කතාබහ නතර කළා.","assistant");return}
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R||!("speechSynthesis"in window)){addAIMessage("මෙම App/Browser එකේ මයික්‍රෆෝන හෝ හඬ පිළිතුරු පහසුකම නැහැ. Android Chrome එකෙන් උත්සාහ කරන්න.","assistant");return}
 aiVoiceCallMode=true;aiVoiceBusy=true;const b=$("aiVoiceCall");b.classList.add("active");b.textContent="⏹ කතාබහ නවත්වන්න";
 const hello="ආයුබෝවන්! කියන්නකෝ, මම අහගෙන ඉන්නේ. බිල්පත්, බඩු මිල, ලොරි ගිණුම් ගැන ඕන දෙයක් අහන්න.";addAIMessage(hello,"assistant");
 speakAI(hello,()=>{aiVoiceBusy=false;startAIListening()});
}
function parseAIDraft(answer){const raw=String(answer||"").replace(/```(?:json)?/gi,"").replace(/```/g,"").trim(),first=raw.indexOf("{"),last=raw.lastIndexOf("}");if(first<0||last<=first)return{type:"chat",answer:raw||"හා, කියන්නකෝ. මම අහගෙන ඉන්නම්."};try{return JSON.parse(raw.slice(first,last+1))}catch(_){return{type:"chat",answer:raw||"හා, කියන්නකෝ. මම අහගෙන ඉන්නම්."}}}
function normalizeAIDraft(d){
 if(d.missing&&d.missing.length)throw new Error("තව විස්තර අවශ්‍යයි: "+d.missing.join(", "));
 const tn=String(d.truck||d.truckName||"").trim(),t=db.trucks.find(x=>x.name.trim().toLowerCase()===tn.toLowerCase());
 if(!t)throw new Error("ලොරි අංකය හඳුනාගන්න බැහැ. සැකසුම්වල ඇති නිවැරදි ලොරි අංකය කියන්න.");
 if(!Array.isArray(d.items)||!d.items.length)throw new Error("බඩු වර්ගය සහ කිලෝ ප්‍රමාණය අවශ්‍යයි.");
 const items=d.items.map(x=>{const n=String(x.name||x.item||"").trim(),i=db.items.find(y=>y.name.trim().toLowerCase()===n.toLowerCase()),kg=Number(x.kg??x.qty??x.quantity);if(!i)throw new Error("“"+n+"” බඩු වර්ගය මිල ලැයිස්තුවේ නැහැ.");if(!Number.isFinite(kg)||kg<=0)throw new Error("“"+n+"” සඳහා නිවැරදි කිලෝ ප්‍රමාණය කියන්න.");return{item:i,kg}});
 const basins=(Array.isArray(d.basins)?d.basins:[]).map(x=>{const n=String(x.name||x.item||"").trim(),b=db.basins.find(y=>y.name.trim().toLowerCase()===n.toLowerCase()),count=Number(x.count??x.qty??x.quantity);if(!b)throw new Error("“"+n+"” බේසම්/කොප්ප වර්ගය හඳුනාගන්න බැහැ.");if(!Number.isInteger(count)||count<0)throw new Error("බේසම්/කොප්ප ගණන සම්පූර්ණ කෑලි ගණනක් විය යුතුයි.");return{basin:b,count}});
 const driver=String(d.driver||d.driverName||t.driver||"").trim();
 const date=String(d.date||todayISO());if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error("බිල් දිනය නිවැරදි නැහැ.");
 if(db.bills.some(b=>b.date===date&&b.truckId===t.id))throw new Error("මෙම ලොරියට මේ දිනයේ බිල්පතක් දැනටමත් තිබෙනවා.");
 const num=(k,f=0)=>{const n=Number(d[k]??f);if(!Number.isFinite(n)||n<0)throw new Error("මුදල් අගයක් නිවැරදි නැහැ: "+k);return n};
 return{truck:t,driver,date,items,basins,advance:num("advance"),hire:num("hire",Number($("hire").value)||0),debtDeduction:num("debtDeduction"),paidAmount:num("paidAmount"),note:String(d.note||"")};
}
function showAIDraftPreview(n){
 populateAIBillForm(n);
 const scrap=n.items.filter(x=>x.item.category==="scrap").reduce((v,x)=>v+x.kg*x.item.price,0);
 const bottle=n.items.filter(x=>x.item.category==="bottle").reduce((v,x)=>v+x.kg*x.item.price,0);
 const basinLines=n.basins.map(x=>({name:x.basin.name,qty:x.count,price:x.basin.price,amount:x.count*x.basin.price}));
 const basin=basinLines.reduce((v,x)=>v+x.amount,0),goodsTotal=scrap+bottle;
 const issued=n.advance+n.hire+basin,baseNet=goodsTotal-issued,oldDebt=outstanding(n.truck.id);
 const maxDeduction=Math.min(Math.max(0,baseNet),oldDebt),finalNet=baseNet-n.debtDeduction;
 const providedTotal=issued+n.debtDeduction,dueToDriver=Math.max(0,Math.max(0,finalNet)-n.paidAmount);
 const totals={scrap,bottle,goodsTotal,basin,advance:n.advance,hire:n.hire,issued,providedTotal,baseNet,deduction:n.debtDeduction,finalNet,oldDebt,maxDeduction,paid:n.paidAmount,dueToDriver};
 const lines=n.items.map(x=>({name:x.item.name,category:x.item.category,qty:x.kg,unit:"kg",price:x.item.price,amount:x.kg*x.item.price}));
 const draftBill={id:"ai-draft",date:n.date,truckId:n.truck.id,truckName:n.truck.name,driver:n.driver||n.truck.driver||"",advance:n.advance,hire:n.hire,basinLines,lines,debtDeduction:n.debtDeduction,paidAmount:n.paidAmount,dueToDriver,paymentEvents:[],paymentStatus:finalNet<0?"driver_owes":finalNet===0?"balanced":dueToDriver<=0?"paid":n.paidAmount>0?"partial":"pending",note:n.note,totals};
 const card=document.createElement("div");card.className="ai-bubble assistant ai-draft-preview";
 const heading=document.createElement("b");heading.textContent="ඔබේ ඇප් එකේ නිල බිල් ආකෘතිය — කෙටුම්පත";card.appendChild(heading);
 const frame=document.createElement("iframe");frame.title="බිල් කෙටුම්පත";frame.setAttribute("sandbox","allow-same-origin");frame.style.cssText="display:block;width:100%;height:900px;border:1px solid #d8e1da;border-radius:10px;background:#fff;margin-top:10px";frame.srcdoc=billHTML(draftBill);card.appendChild(frame);
 if(n.debtDeduction>maxDeduction){const warn=document.createElement("p");warn.textContent="⚠️ පරණ ණයෙන් අඩු කළ මුදල අවසර ලැබෙන සීමාව ඉක්මවයි.";card.appendChild(warn)}
 if(n.paidAmount>Math.max(0,finalNet)){const warn=document.createElement("p");warn.textContent="⚠️ ගෙවූ මුදල ගෙවිය යුතු මුදලට වඩා වැඩියි.";card.appendChild(warn)}
 const actions=document.createElement("div");actions.className="ai-draft-actions";
 const ok=document.createElement("button");ok.type="button";ok.className="btn-primary";ok.textContent="තහවුරු කර මේ බිල් ආකෘතියෙන් සුරකින්න";
 ok.onclick=()=>{try{
  $("truckSelect").value=n.truck.id;
  const previousDriver=n.truck.driver||"";n.truck.driver=n.driver||n.truck.driver||"";
  $("driverName").value=n.truck.driver;
  $("billDate").value=n.date;$("advance").value=n.advance;$("hire").value=n.hire;$("debtDeduction").value=n.debtDeduction;$("paidAmount").value=n.paidAmount;$("billNote").value=n.note;
  $("scrapRows").innerHTML="";$("bottleRows").innerHTML="";
  n.items.forEach(x=>{const r=addItemRow(x.item.category,x.item.id);r.querySelector(".qty").value=x.kg});
  drawBasins();n.basins.forEach(x=>{const r=[...$("basinRows").querySelectorAll(".basin-row")].find(y=>y.dataset.id===x.basin.id);if(r)r.querySelector("input").value=x.count});
  const totalsNow=calculate();
  if(totalsNow.deduction>totalsNow.maxDeduction)throw new Error("පරණ ණයෙන් අඩු කරන මුදල අවසර ලැබෙන උපරිමයට වඩා වැඩියි. මුදල නිවැරදි කරන්න.");
  if(totalsNow.paid>Math.max(0,totalsNow.finalNet))throw new Error("ගෙවූ මුදල රියදුරුට ගෙවිය යුතු මුදලට වඩා වැඩියි. මුදල නිවැරදි කරන්න.");
  n.truck.driver=n.driver||previousDriver;switchTab("bill");const before=db.bills.length;saveBill();if(db.bills.length>before){aiBillSession=null;pendingAIAction=null;addAIMessage("බිල්පත ඇප් එකේ සාමාන්‍ය ක්‍රමයෙන් සාර්ථකව සුරැකුණා.","assistant");ok.disabled=true}else n.truck.driver=previousDriver;
 }catch(e){n.truck.driver=previousDriver;alert(e.message||"බිල්පත සකස් කිරීමේ දෝෂයක්.")}};
 const cancel=document.createElement("button");cancel.type="button";cancel.className="btn-light";cancel.textContent="අවලංගු කරන්න";cancel.onclick=()=>{if(pendingAIAction?.card===card)pendingAIAction=null;aiBillSession=null;card.remove();};
 actions.append(ok,cancel);card.appendChild(actions);$("aiMessages").appendChild(card);$("aiMessages").scrollTop=$("aiMessages").scrollHeight;pendingAIAction={card,confirm:()=>ok.click(),cancel:()=>cancel.click()};
}

function buildAIContext(){
 const recent=[...db.bills].sort((a,b)=>(b.date||"").localeCompare(a.date||"")||(b.createdAt||"").localeCompare(a.createdAt||"")).slice(0,5).map(b=>{
  const lines=Array.isArray(b.lines)?b.lines:[];
  return {date:b.date,truck:b.truckName,driver:b.driver,
   items:lines.slice(0,10).map(x=>({item:x.name,category:x.category,kg:x.qty,unitPrice:x.price,total:x.amount})),
   basins:(b.basinLines||[]).slice(0,8).map(x=>({item:x.name,count:x.qty,unitPrice:x.price,total:x.amount})),
   scrapTotal:b.totals?.scrap||0,bottleTotal:b.totals?.bottle||0,basinTotal:b.totals?.basin||0,
   advance:b.advance||0,truckHire:b.hire||0,oldDebtDeduction:b.debtDeduction||0,
   paid:b.paidAmount||0,driverDue:b.dueToDriver??0,finalBalance:b.totals?.finalNet||0};
 });
 const month=todayISO().slice(0,7);
 const monthBills=db.bills.filter(b=>(b.date||"").startsWith(month));
 const total=(rows,fn)=>rows.reduce((sum,b)=>sum+(Number(fn(b))||0),0);
 return {
  business:"W-BANDARA & SON",generatedAt:new Date().toISOString(),localDate:todayISO(),
  note:"මෙය ඇප් එකේ සත්‍ය දත්ත සාරාංශයකි. ලාභය/විකුණුම් දත්ත නොමැති නිසා ඒවා අනුමාන නොකරන්න.",
  trucks:db.trucks.map(t=>({truck:t.name,driver:t.driver||"",outstandingDebt:outstanding(t.id)})),
  totalOutstandingDebt:db.trucks.reduce((s,t)=>s+outstanding(t.id),0),
  currentItemPrices:db.items.map(i=>({item:i.name,category:i.category==="bottle"?"බෝතල්":"පරණ බඩු",pricePerKg:i.price})),
  basinCupPrices:db.basins.map(b=>({item:b.name,priceEach:b.price})),
  billCount:db.bills.length,
  allTimeTotals:{purchases:total(db.bills,b=>(b.totals?.scrap||0)+(b.totals?.bottle||0)),paidToDrivers:total(db.bills,b=>b.paidAmount||0),driverDue:total(db.bills,b=>b.dueToDriver||0),newDebt:total(db.bills,b=>Math.max(0,-(b.totals?.baseNet||0)))},
  currentMonth:{month,billCount:monthBills.length,purchases:total(monthBills,b=>(b.totals?.scrap||0)+(b.totals?.bottle||0)),advances:total(monthBills,b=>b.advance||0),truckHire:total(monthBills,b=>b.hire||0),basins:total(monthBills,b=>b.totals?.basin||0),paidToDrivers:total(monthBills,b=>b.paidAmount||0),driverDue:total(monthBills,b=>b.dueToDriver||0)},
  recentBills:recent
 };
}
function addAIMessage(content,role){
 const el=document.createElement("div");
 el.className="ai-bubble "+(role==="user"?"user":"assistant");
 el.textContent=content;
 $("aiMessages").appendChild(el);
 $("aiMessages").scrollTop=$("aiMessages").scrollHeight;
 return el;
}
let pendingAIAction=null;

let aiBillSession=null;
function startAIBillSession(){
 aiBillSession={truck:"",driver:"",date:todayISO(),items:[],basins:[],advance:0,hire:2500,debtDeduction:0,paidAmount:0,note:""};
 aiBillCollecting=true;aiBillMode=true;$("aiBillMode").classList.add("active");$("aiBillMode").textContent="✓ බිල් විස්තර අහගෙන ඉන්නවා";$("aiInput").placeholder="බිල් විස්තර එකින් එක කියන්න...";
 switchTab("bill");resetBillForm();
}
function mergeAIBillSession(d){
 if(!aiBillSession)startAIBillSession();const b=d.bill&&typeof d.bill==="object"?d.bill:d;
 for(const k of ["truck","driver","date","advance","hire","debtDeduction","paidAmount","note"]){const aliases={truck:"truckName",driver:"driverName"};const v=b[k]??b[aliases[k]];if(v!==undefined&&v!==null&&v!=="")aiBillSession[k]=v}
 for(const k of ["items","basins"])if(Array.isArray(b[k])){const m=new Map((aiBillSession[k]||[]).map(x=>[String(x.name||"").toLowerCase(),x]));for(const x of b[k]){const name=String(x.name||x.item||"").trim();if(name)m.set(name.toLowerCase(),k==="items"?{name,kg:x.kg??x.qty??x.quantity}:{name,count:x.count??x.qty??x.quantity})}aiBillSession[k]=[...m.values()]}
 for(const name of (b.removeItems||[]))aiBillSession.items=aiBillSession.items.filter(x=>x.name.toLowerCase()!==String(name).toLowerCase());
 for(const name of (b.removeBasins||[]))aiBillSession.basins=aiBillSession.basins.filter(x=>x.name.toLowerCase()!==String(name).toLowerCase());
}
function populateAIBillForm(n){
 const t=n.truck||db.trucks.find(x=>x.name.toLowerCase()===String(n.truckName||"").toLowerCase());if(t)$("truckSelect").value=t.id;
 $("billDate").value=n.date||todayISO();$("driverName").value=n.driver||t?.driver||"";
 $("advance").value=Number(n.advance)||0;$("hire").value=Number(n.hire)||0;$("debtDeduction").value=Number(n.debtDeduction)||0;$("paidAmount").value=Number(n.paidAmount)||0;$("billNote").value=n.note||"";
 $("scrapRows").innerHTML="";$("bottleRows").innerHTML="";
 (n.items||[]).forEach(x=>{const item=x.item||db.items.find(i=>i.name.toLowerCase()===String(x.name||"").toLowerCase());if(item){const r=addItemRow(item.category,item.id);r.querySelector(".qty").value=x.kg??x.qty??0}});
 if(!(n.items||[]).length){addItemRow("scrap");addItemRow("bottle")}
 drawBasins();(n.basins||[]).forEach(x=>{const b=x.basin||db.basins.find(y=>y.name.toLowerCase()===String(x.name||"").toLowerCase());const r=b&&[...$("basinRows").querySelectorAll(".basin-row")].find(y=>y.dataset.id===b.id);if(r)r.querySelector("input").value=x.count??x.qty??0});calculate();
}
function renderAIBillSession(){if(!aiBillSession)return;const t=db.trucks.find(x=>x.name.trim().toLowerCase()===String(aiBillSession.truck||"").trim().toLowerCase());populateAIBillForm({truck:t,driver:aiBillSession.driver,date:aiBillSession.date,items:aiBillSession.items,basins:aiBillSession.basins,advance:aiBillSession.advance,hire:aiBillSession.hire,debtDeduction:aiBillSession.debtDeduction,paidAmount:aiBillSession.paidAmount,note:aiBillSession.note})}
function buildAIControlContext(){const x=buildAIContext();return{business:x.business,localDate:x.localDate,trucks:x.trucks,currentItemPrices:x.currentItemPrices,basinCupPrices:x.basinCupPrices,totalOutstandingDebt:x.totalOutstandingDebt,currentMonth:x.currentMonth,allTimeTotals:x.allTimeTotals,recentBills:x.recentBills.slice(0,3),activeBill:aiBillSession}}
function exactAIItem(n){return db.items.find(x=>x.name.trim().toLowerCase()===String(n||"").trim().toLowerCase())}
function exactAIBasin(n){return db.basins.find(x=>x.name.trim().toLowerCase()===String(n||"").trim().toLowerCase())}
function localAIPriceAnswer(message){const q=String(message||"").toLowerCase();if(!/(මිල|රේට්|rate|කීයද|කීයයි|බලල කිය)/i.test(q))return false;const i=db.items.find(x=>q.includes(x.name.toLowerCase()));if(i){const a=i.name+" වල දැනට තියෙන මිල "+money(i.price)+"/kgයි.";addAIMessage(a,"assistant");speakAI(a);return true}const b=db.basins.find(x=>q.includes(x.name.toLowerCase()));if(b){const a=b.name+" එකක මිල "+money(b.price)+"යි.";addAIMessage(a,"assistant");speakAI(a);return true}return false}
function applyAIItemAction(d){
 const op=String(d.operation||d.action||"update").toLowerCase(),old=exactAIItem(d.item||d.oldName||d.name),name=String(d.name||d.newName||d.item||"").trim(),price=Number(d.price),cat=d.category==="bottle"?"bottle":d.category==="scrap"?"scrap":old?.category;
 if(op==="add"){if(!name||!Number.isFinite(price)||price<0||!cat)throw new Error("බඩු නම, මිල සහ පරණ බඩුද බෝතල්ද කියලා කියන්න.");if(db.items.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw new Error("මෙම බඩු වර්ගය දැනටමත් තිබෙනවා.");showAIActionPreview("අලුත් බඩු වර්ගයක් එක් කරන්න",name+" · "+money(price)+"/kg · "+cat,()=>{db.items.push({id:uid(),name,price,category:cat});if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawPrices();refreshItemOptions()});return}
 if(!old)throw new Error("මිල ලැයිස්තුවේ ඇති නිවැරදි බඩු නම කියන්න.");
 if(op==="delete"){showAIActionPreview("බඩු වර්ගය ඉවත් කරන්න",old.name+" වත්මන් මිල ලැයිස්තුවෙන් ඉවත් වේ. පැරණි බිල් වෙනස් නොවේ.",()=>{db.items=db.items.filter(x=>x.id!==old.id);if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawPrices();refreshItemOptions()});return}
 if(!Number.isFinite(price)||price<0||!name)throw new Error("අලුත් නම සහ කිලෝ මිල අවශ්‍යයි.");showAIActionPreview("බඩු විස්තර වෙනස් කරන්න",old.name+" → "+name+"\nපැරණි මිල "+money(old.price)+" /kg\nඅලුත් මිල "+money(price)+" /kg",()=>{old.name=name;old.price=price;old.category=cat;if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawPrices();refreshItemOptions();calculate()});
}
function applyAIBasinAction(d){
 const op=String(d.operation||d.action||"update").toLowerCase(),old=exactAIBasin(d.item||d.oldName||d.name),name=String(d.name||d.newName||d.item||"").trim(),price=Number(d.price);
 if(op==="add"){if(!name||!Number.isFinite(price)||price<0)throw new Error("නම සහ එකක මිල අවශ්‍යයි.");if(db.basins.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw new Error("එම වර්ගය දැනටමත් තිබෙනවා.");showAIActionPreview("බේසම්/කොප්ප වර්ගයක් එක් කරන්න",name+" · "+money(price),()=>{db.basins.push({id:uid(),name,price});if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawPrices();drawBasins();calculate()});return}
 if(!old)throw new Error("එම බේසම්/කොප්ප වර්ගය හඳුනාගන්න බැහැ.");
 if(op==="delete"){showAIActionPreview("බේසම්/කොප්ප වර්ගය ඉවත් කරන්න",old.name+" මිල ලැයිස්තුවෙන් ඉවත් වේ.",()=>{db.basins=db.basins.filter(x=>x.id!==old.id);if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawPrices();drawBasins();calculate()});return}
 if(!Number.isFinite(price)||price<0)throw new Error("නිවැරදි එකක මිලක් කියන්න.");showAIActionPreview("බේසම්/කොප්ප මිල වෙනස් කරන්න",old.name+" · "+money(old.price)+" → "+money(price),()=>{old.price=price;if(name)old.name=name;if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawPrices();drawBasins();calculate()});
}
function applyAITruckAction(d){
 const op=String(d.operation||d.action||"update").toLowerCase(),old=aiTruck(d.truck||d.oldName||d.name),name=String(d.name||d.newName||d.truck||"").trim(),driver=String(d.driver||"").trim();
 if(op==="add"){if(!name)throw new Error("ලොරි අංකය අවශ්‍යයි.");if(db.trucks.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw new Error("මෙම ලොරිය දැනටමත් තිබෙනවා.");showAIActionPreview("අලුත් ලොරියක් එක් කරන්න",name+" · "+(driver||"රියදුරු නම නැත"),()=>{db.trucks.push({id:uid(),name,driver});if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawTrucks();drawDebts();renderDashboard()});return}
 if(!old)throw new Error("ලොරි අංකය හඳුනාගන්න බැහැ.");
 if(op==="delete"){if(outstanding(old.id)>0||db.bills.some(b=>b.truckId===old.id))throw new Error("ණය හෝ පැරණි බිල්පත් ඇති ලොරියක් ඉවත් කළ නොහැකියි.");showAIActionPreview("ලොරිය ඉවත් කරන්න",old.name+" ලැයිස්තුවෙන් ඉවත් වේ.",()=>{db.trucks=db.trucks.filter(x=>x.id!==old.id);if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawTrucks();drawDebts();renderDashboard()});return}
 if(!name&&!driver)throw new Error("වෙනස් කළ යුතු විස්තර කියන්න.");showAIActionPreview("ලොරි විස්තර වෙනස් කරන්න",old.name+" → "+(name||old.name)+"\nරියදුරු: "+(driver||old.driver),()=>{if(name)old.name=name;if(driver)old.driver=driver;if(!persist())throw new Error("සුරැකීම අසාර්ථකයි");drawTrucks();drawDebts();renderDashboard();renderHistory()});
}

function aiTruck(name){const n=String(name||"").trim().toLowerCase();return db.trucks.find(t=>t.name.trim().toLowerCase()===n)}
function showAIActionPreview(title,details,commit){
 const card=document.createElement("div");card.className="ai-bubble assistant ai-draft-preview";
 const heading=document.createElement("b");heading.textContent=title;card.appendChild(heading);
 const p=document.createElement("p");p.textContent=details;card.appendChild(p);
 const actions=document.createElement("div");actions.className="ai-draft-actions";
 const yes=document.createElement("button");yes.type="button";yes.className="btn-primary";yes.textContent="තහවුරු කරන්න";
 yes.onclick=()=>{if(!pendingAIAction||pendingAIAction.card!==card)return;const action=pendingAIAction;pendingAIAction=null;try{commit();card.remove();addAIMessage("වැඩේ සාර්ථකව කළා.","assistant");if(aiVoiceCallMode)speakAI("හරි, ඒ වැඩේ සාර්ථකව කළා.",()=>{aiVoiceBusy=false;startAIListening()})}catch(e){addAIMessage("වැඩේ කරන්න බැරි වුණා: "+(e.message||e),"assistant")}};
 const no=document.createElement("button");no.type="button";no.className="btn-light";no.textContent="අවලංගු කරන්න";
 no.onclick=()=>{if(pendingAIAction?.card===card)pendingAIAction=null;card.remove();addAIMessage("හරි, ඒ වෙනස අවලංගු කළා.","assistant");if(aiVoiceCallMode){aiVoiceBusy=false;startAIListening()}};
 actions.append(yes,no);card.appendChild(actions);$("aiMessages").appendChild(card);$("aiMessages").scrollTop=$("aiMessages").scrollHeight;
 pendingAIAction={card,confirm:()=>yes.click(),cancel:()=>no.click()};
}
function handleAICommand(d){
 const answer=String(d.answer||"").trim();
 if(d.type==="chat"){const text=answer||"කියන්නකෝ, තව විස්තර ටිකක් කියන්න.";addAIMessage(text,"assistant");speakAI(text,()=>{if(aiVoiceCallMode){aiVoiceBusy=false;startAIListening()}});return}
 if(d.type==="navigate"){
  const tab=String(d.tab||"").toLowerCase();if(!["bill","history","debts","reports","manage","ai"].includes(tab))throw new Error("ඇප් එකේ එම කොටස හඳුනාගන්න බැහැ.");
  switchTab(tab);const text=answer||"ඔයා ඉල්ලපු කොටසට ගියා.";addAIMessage(text,"assistant");speakAI(text,()=>{if(aiVoiceCallMode){aiVoiceBusy=false;startAIListening()}});return
 }
 if(d.type==="bill_draft"){const merged={...d};if(aiBillSession){if(!merged.truck)merged.truck=aiBillSession.truck;if(!merged.driver)merged.driver=aiBillSession.driver;merged.items=[...new Map([...(aiBillSession.items||[]),...(merged.items||[])].map(x=>[String(x.name||x.item||"").toLowerCase(),x])).values()];merged.basins=[...new Map([...(aiBillSession.basins||[]),...(merged.basins||[])].map(x=>[String(x.name||x.item||"").toLowerCase(),x])).values()];for(const k of ["date","advance","hire","debtDeduction","paidAmount","note"])if(merged[k]===undefined||merged[k]===null||merged[k]===""||(merged[k]===0&&aiBillSession[k]!==0))merged[k]=aiBillSession[k]}const n=normalizeAIDraft(merged);aiBillCollecting=false;aiBillMode=false;$("aiBillMode").classList.remove("active");$("aiBillMode").textContent="＋ බිල්පතක් හදන්න";$("aiInput").placeholder="AI වෙත පණිවිඩය ලියන්න";showAIDraftPreview(n);if(aiVoiceCallMode)speakAI("බිල් කෙටුම්පත සකස් කළා. තිරයේ විස්තර බලලා තහවුරු කරන්න.",()=>{aiVoiceBusy=false;startAIListening()});return}
 if(d.type==="payment_draft"){
  const t=aiTruck(d.truck),amount=Number(d.amount);if(!t)throw new Error("ලොරි අංකය හඳුනාගන්න බැහැ.");const balance=outstanding(t.id);
  if(!Number.isFinite(amount)||amount<=0||amount>balance)throw new Error("ගෙවීම ධන මුදලක් විය යුතු අතර "+money(balance)+" ණය ශේෂය ඉක්මවන්න බැහැ.");
  showAIActionPreview("ණය ගෙවීම තහවුරු කරන්න",t.name+" වෙතින් ලැබුණු මුදල: "+money(amount)+"\nදැනට ණය: "+money(balance)+"\nගෙවීමෙන් පසු ඉතිරි ණය: "+money(balance-amount),()=>{
   db.debts[t.id]=balance-amount;addDebtEvent(t.id,t.name,t.driver,"payment",amount,db.debts[t.id],null,"AI සහායකයා හරහා සටහන් කළ ගෙවීම");
   if(!persist())throw new Error("දත්ත සුරැකීමට නොහැකි වුණා.");drawDebts();renderDashboard();
  });if(aiVoiceCallMode)speakAI("ගෙවීමේ විස්තර සකස් කළා. තහවුරු කළොත් පමණක් සටහන් කරනවා.",()=>{aiVoiceBusy=false;startAIListening()});return
 }
 if(d.type==="debt_draft"){
  const t=aiTruck(d.truck),amount=Number(d.amount);if(!t)throw new Error("ලොරි අංකය හඳුනාගන්න බැහැ.");if(!Number.isFinite(amount)||amount<=0)throw new Error("ණය මුදල නිවැරදි නැහැ.");
  const balance=outstanding(t.id);showAIActionPreview("අලුත් ණයක් එක් කිරීම තහවුරු කරන්න",t.name+" සඳහා එක් කරන ණය: "+money(amount)+"\nදැනට ණය: "+money(balance)+"\nඅලුත් ණය ශේෂය: "+money(balance+amount),()=>{
   db.debts[t.id]=balance+amount;addDebtEvent(t.id,t.name,t.driver,"opening_debt",amount,db.debts[t.id],null,"AI සහායකයා හරහා එක් කළ ණය");
   if(!persist())throw new Error("දත්ත සුරැකීමට නොහැකි වුණා.");drawDebts();renderDashboard();
  });if(aiVoiceCallMode)speakAI("ණය විස්තර සකස් කළා. තහවුරු කළොත් පමණක් සටහන් කරනවා.",()=>{aiVoiceBusy=false;startAIListening()});return
 }
 if(d.type==="price_draft"){
  const n=String(d.item||"").trim(),item=db.items.find(x=>x.name.trim().toLowerCase()===n.toLowerCase()),price=Number(d.price);
  if(!item)throw new Error("එම බඩු වර්ගය මිල ලැයිස්තුවේ නැහැ.");if(!Number.isFinite(price)||price<0)throw new Error("අලුත් මිල නිවැරදි නැහැ.");
  const old=item.price;showAIActionPreview("බඩු මිල වෙනස් කිරීම තහවුරු කරන්න",item.name+"\nපැරණි මිල: "+money(old)+"/kg\nඅලුත් මිල: "+money(price)+"/kg",()=>{
   item.price=price;if(!persist())throw new Error("දත්ත සුරැකීමට නොහැකි වුණා.");drawPrices();refreshItemOptions();calculate();
  });if(aiVoiceCallMode)speakAI("මිල වෙනස් කිරීමේ විස්තර සකස් කළා. තහවුරු කළොත් පමණක් වෙනස් කරනවා.",()=>{aiVoiceBusy=false;startAIListening()});return
 }
 if(d.type==="driver_draft"){
  const t=aiTruck(d.truck),driver=String(d.driver??"").trim();if(!t)throw new Error("ලොරි අංකය හඳුනාගන්න බැහැ.");if(!driver)throw new Error("රියදුරුගේ නම කියන්න.");
  const old=t.driver||"නම ඇතුළත් කර නැත";showAIActionPreview("රියදුරුගේ නම වෙනස් කිරීම තහවුරු කරන්න",t.name+"\nපැරණි නම: "+old+"\nඅලුත් නම: "+driver,()=>{
   t.driver=driver;if(!persist())throw new Error("දත්ත සුරැකීමට නොහැකි වුණා.");drawTrucks();drawDebts();renderDashboard();
  });if(aiVoiceCallMode)speakAI("රියදුරුගේ නම වෙනස් කිරීම සූදානම්. තහවුරු කරන්න.",()=>{aiVoiceBusy=false;startAIListening()});return
 }
 if(d.type==="bill_collect"){mergeAIBillSession(d);renderAIBillSession();const a=String(d.answer||"හරි, ඒ විස්තරයත් බිල්පතට සටහන් කළා. තව කියන්නකෝ.");addAIMessage(a,"assistant");speakAI(a,()=>{if(aiVoiceCallMode){aiVoiceBusy=false;startAIListening()}});return}
 if(d.type==="item_draft"){applyAIItemAction(d);return}
 if(d.type==="basin_draft"){applyAIBasinAction(d);return}
 if(d.type==="truck_manage_draft"){applyAITruckAction(d);return}
 if(d.type==="truck_draft"){
  const name=String(d.truck||d.name||"").trim(),driver=String(d.driver||"").trim();if(!name)throw new Error("ලොරි අංකය කියන්න.");if(db.trucks.some(t=>t.name.toLowerCase()===name.toLowerCase()))throw new Error("මෙම ලොරි අංකය දැනටමත් තිබෙනවා.");
  showAIActionPreview("අලුත් ලොරියක් එක් කිරීම තහවුරු කරන්න","ලොරි අංකය: "+name+"\nරියදුරු: "+(driver||"නම නැත"),()=>{
   db.trucks.push({id:uid(),name,driver});if(!persist())throw new Error("දත්ත සුරැකීමට නොහැකි වුණා.");drawTrucks();drawDebts();renderDashboard();
  });if(aiVoiceCallMode)speakAI("අලුත් ලොරියක් එක් කිරීමට විස්තර සූදානම්. තහවුරු කරන්න.",()=>{aiVoiceBusy=false;startAIListening()});return
 }
 throw new Error("AI ඉල්ලීමේ ක්‍රියාව හඳුනාගන්න බැහැ.");
}
async function sendAIMessage(event){
 event.preventDefault();const input=$("aiInput"),message=input.value.trim();if(!message){if(aiVoiceCallMode){aiVoiceBusy=false;startAIListening()}return}
 addAIMessage(message,"user");input.value="";
 if(pendingAIAction&&/^(හරි|ඔව්|ඔව් කරන්න|තහවුරු කරන්න|සේව් කරන්න|save|confirm|yes|ok)(\s|$)/i.test(message)){pendingAIAction.confirm();return}
 if(pendingAIAction&&/^(නැහැ|එපා|අවලංගු කරන්න|cancel|no)(\s|$)/i.test(message)){pendingAIAction.cancel();return}
 if(!aiBillCollecting&&!aiBillMode&&/(backup|බැකප්|ආරක්ෂිත පිටපත).*(ගන්න|බාගන්න|download|export)|(?:ගන්න|බාගන්න).*(backup|බැකප්)/i.test(message)){exportBackup();addAIMessage("දත්ත Backup ගොනුව බාගත කිරීම ආරම්භ කළා.","assistant");return}
 if(!aiBillCollecting&&!aiBillMode&&/(backup|බැකප්).*(ඇතුළත්|නැවත යොද|restore|import)|(?:ඇතුළත් කරන්න|restore|import).*(backup|බැකප්)/i.test(message)){switchTab("manage");addAIMessage("Backup ගොනුව තෝරන්න. ගොනුව තෝරාගත් පසු දැනට ඇති දත්ත වෙනුවට යෙදීමට ඇප් එක තහවුරු කිරීමක් අසයි.","assistant");$("importFile").click();return}
 if(!aiBillCollecting&&!aiBillMode&&localAIPriceAnswer(message))return;
 $("aiSend").disabled=true;const waiting=addAIMessage("පිළිතුර සකස් කරමින්...","assistant");
 const startsBillCollection=/(මට.{0,60}බිල්.{0,80}(ඕන|ඔන|හදාගන්න|හදන්න|හදලා දෙන්න|හදල දෙන්න)|බිල් එකක්.{0,60}(ඕන|ඔන|හදාගන්න|හදන්න)|මම.{0,80}බිල්.{0,80}(විස්තර|කියන්නම්|එකින් එක)|මං.{0,80}බිල්.{0,80}(විස්තර|කියන්නම්|එකින් එක)|බිල්.*(විස්තර|අහගෙන ඉන්න|හදලා දෙන්න|හදල දෙන්න))/i.test(message);
 if(startsBillCollection&&!aiBillCollecting)startAIBillSession();
 const finalBillRequest=aiBillCollecting&&/(දැන්.*(බිල්|හදන්න)|දැන්.*සකස්|සම්පූර්ණ.*බිල්.*(හද|සකස්)|කෙටුම්පත.*(හද|පෙන්ව))/i.test(message);
 const collectingDetails=aiBillCollecting&&!finalBillRequest;
 if(finalBillRequest){aiBillCollecting=false;aiBillMode=false;$("aiBillMode").classList.remove("active");$("aiBillMode").textContent="＋ බිල්පතක් හදන්න"}
 const billIntent=!collectingDetails&&(finalBillRequest||aiBillMode||/(බිල්|බිල්පත|bill)/i.test(message));
 const instructions=collectingDetails?
 `ඔයා W-BANDARA AI. පරිශීලකයා එක් බිල්පතක විස්තර එකින් එක කියනවා. දැන්ම බිල්පත සකස් නොකරන්න. පෙර history සහ context.activeBill සමඟ මේ පණිවිඩය එකතු කර සම්පූර්ණ යාවත්කාලීන bill object එක JSON එකේ දෙන්න. JSON පමණයි: {"type":"bill_collect","answer":"හරි, ඒ විස්තරයත් සටහන් කළා. තව කියන්න.","bill":{"truck":"","driver":"","date":"YYYY-MM-DD","items":[{"name":"exact item name","kg":1}],"basins":[{"name":"exact basin name","count":1}],"advance":null,"hire":null,"debtDeduction":null,"paidAmount":null,"note":null}}. වෙනස් නොකළ මුදල් අගයන්ට null දෙන්න; කලින් අගය තබාගන්න. කලින් එකතු කළ දත්ත අමතක නොකරන්න. අලුත් අගයක් නොකියූ විට කලින් අගය තබාගන්න. truck/item/basin නම සහ මිල context ලැයිස්තුවෙන්ම ගන්න. වැරදිව ඇසුණු හෝ සැක සහිත අංකයක් bill එකට නොදමා ඒ අගය නැවත කියා තහවුරු කරන්න. රියදුරු නම කියන එක bill එකේ driver field එකට පමණයි. බේසම්/කෝප්ප ගණන සම්පූර්ණ කෑලි ගණනයි, kg නොවේ. අයිතමයක් ඉවත් කරන ලෙස කිව්වොත් bill.removeItems හෝ bill.removeBasins තුළ exact නම දෙන්න. ප්‍රමාණයක් වෙනස් කළොත් එම item එකේ නව kg/count අගය දෙන්න. පරිශීලකයා පැහැදිලිව "දැන් බිල් එක හදන්න" කියන තුරු එකතු කිරීම දිගටම කරගෙන යන්න.`
 :billIntent?
 `W-BANDARA & SON bill assistant. Use all recent history and context.activeBill. Create one complete bill_draft only because user explicitly asks to prepare it now. Return ONLY JSON {"type":"bill_draft","truck":"exact truck name","driver":"name","date":"YYYY-MM-DD","items":[{"name":"exact item","kg":10}],"basins":[{"name":"exact basin","count":1}],"advance":0,"hire":2500,"debtDeduction":0,"paidAmount":0,"note":"","missing":[],"answer":"..."}. Merge all previously collected details. Use exact app item names and current prices. Never guess numbers, items or prices; ask for unclear/missing details. Basin/cup counts are integer pieces, never kg. Preserve scrap and bottle categories from context.`
 :`ඔයා W-BANDARA AI. ස්වභාවික සරල සිංහලෙන් පිළිතුරු දෙන්න. JSON පමණයි. Supported actions: {"type":"chat","answer":"..."}, {"type":"navigate","tab":"bill|history|debts|reports|manage|ai","answer":"..."}, {"type":"price_draft","item":"exact item","price":80,"answer":"..."}, {"type":"item_draft","operation":"add|update|delete","item":"existing exact item","name":"new/exact name","price":80,"category":"scrap|bottle","answer":"..."}, {"type":"basin_draft","operation":"add|update|delete","item":"exact basin","name":"new name","price":80,"answer":"..."}, {"type":"truck_manage_draft","operation":"add|update|delete","truck":"exact truck","name":"new truck name","driver":"driver","answer":"..."}, {"type":"driver_draft","truck":"exact truck","driver":"new name","answer":"..."}, {"type":"payment_draft","truck":"exact truck","amount":1000,"answer":"..."}, {"type":"debt_draft","truck":"exact truck","amount":1000,"answer":"..."}. For changes show confirmation only; never say saved before confirmation. Use current context values for prices, debts, bills and reports. Never guess. Ask one short question if unclear.`;
 try{
  const context=buildAIControlContext();
  const response=await fetch(AI_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
   message:message+"\n"+instructions,
   history:aiHistory.slice(-8).map(x=>({role:x.role,content:String(x.content||"").slice(0,350)})),
   context:collectingDetails||billIntent?context:{business:context.business,localDate:context.localDate,trucks:context.trucks,currentItemPrices:context.currentItemPrices,basinCupPrices:context.basinCupPrices,totalOutstandingDebt:context.totalOutstandingDebt,currentMonth:context.currentMonth,allTimeTotals:context.allTimeTotals,recentBills:context.recentBills}
  })});
  let data={};try{data=await response.json()}catch(_){}
  if(!response.ok||!data.answer)throw new Error(data.error||"AI සේවාවෙන් පිළිතුරක් ලැබුණේ නැහැ.");
  aiHistory.push({role:"user",content:message},{role:"assistant",content:data.answer});aiHistory=aiHistory.slice(-20);
  try{const d=parseAIDraft(data.answer);if(billIntent&&aiBillSession&&d.type==="chat"){aiBillCollecting=true;aiBillMode=true;$("aiBillMode").classList.add("active");$("aiBillMode").textContent="✓ බිල් විස්තර අහගෙන ඉන්නවා"}if(["bill_collect","bill_draft","chat","navigate","payment_draft","debt_draft","price_draft","driver_draft","truck_draft","item_draft","basin_draft","truck_manage_draft"].includes(d.type))handleAICommand(d);else{const a=String(d.answer||"AI පිළිතුර තේරුම් ගන්න බැරි වුණා.");addAIMessage(a,"assistant");speakAI(a,()=>{if(aiVoiceCallMode){aiVoiceBusy=false;startAIListening()}})}waiting.remove()}
  catch(e){if(billIntent&&aiBillSession){aiBillCollecting=true;aiBillMode=true;$("aiBillMode").classList.add("active");$("aiBillMode").textContent="✓ බිල් විස්තර අහගෙන ඉන්නවා"}waiting.remove();const a=String(e.message||e);addAIMessage(a,"assistant");speakAI(a,()=>{if(aiVoiceCallMode){aiVoiceBusy=false;startAIListening()}})}
 }catch(error){if(billIntent&&aiBillSession){aiBillCollecting=true;aiBillMode=true;$("aiBillMode").classList.add("active");$("aiBillMode").textContent="✓ බිල් විස්තර අහගෙන ඉන්නවා"}const msg="AI සම්බන්ධතාවයේ ගැටලුවක්: "+String(error.message||error)+"\nඅන්තර්ජාලය සහ AI සේවාව පරීක්ෂා කරන්න.";waiting.textContent=msg;if(aiVoiceCallMode)speakAI("සමාවෙන්න, දැන් සම්බන්ධතාවයේ පොඩි ගැටලුවක් තියෙනවා. ආයෙත් කියන්නකෝ.",()=>{aiVoiceBusy=false;startAIListening()})}
 finally{$("aiSend").disabled=false;if(!aiVoiceCallMode)input.focus();$("aiMessages").scrollTop=$("aiMessages").scrollHeight}
}
$("aiForm").addEventListener("submit",sendAIMessage);
$("aiBillMode").onclick=()=>{if(aiBillCollecting){if(confirm("දැනට එකතු කළ AI බිල් විස්තර අවලංගු කරන්නද?")){aiBillSession=null;aiBillCollecting=false;aiBillMode=false;resetBillForm();$("aiBillMode").classList.remove("active");$("aiBillMode").textContent="＋ බිල්පතක් හදන්න"}}else startAIBillSession()};
$("aiMic").onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){addAIMessage("මෙම Browser/App එකේ හඬ හඳුනාගැනීම සහාය නොදක්වයි. Chrome Browser එකෙන් උත්සාහ කරන්න.","assistant");return}const r=new R();r.lang="si-LK";r.interimResults=false;r.maxAlternatives=1;$("aiMic").disabled=true;r.onresult=e=>{$("aiInput").value=e.results[0][0].transcript;$("aiInput").focus()};r.onerror=e=>addAIMessage("මයික්‍රෆෝන ගැටලුවක්: "+e.error,"assistant");r.onend=()=>$("aiMic").disabled=false;try{r.start()}catch(e){$("aiMic").disabled=false;addAIMessage("මයික්‍රෆෝනය ආරම්භ කළ නොහැකියි. අවසර පරීක්ෂා කරන්න.","assistant")}};
$("aiSpeak").onclick=()=>{aiSpeakEnabled=!aiSpeakEnabled;$("aiSpeak").classList.toggle("active",aiSpeakEnabled);$("aiSpeak").textContent=aiSpeakEnabled?"🔊 හඬ පිළිතුරු ON":"🔈 හඬින් අහන්න OFF";if(!aiSpeakEnabled&&"speechSynthesis"in window&&!aiVoiceCallMode)window.speechSynthesis.cancel()};
$("aiVoiceCall").onclick=toggleAIVoiceCall;
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopAIListening();else if(aiVoiceCallMode&&!aiVoiceBusy)startAIListening()});

document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
$("truckSelect").addEventListener("change",()=>{$("driverName").value=truck()?.driver||"";calculate()});
$("driverName").addEventListener("input",()=>{const t=truck();if(t)t.driver=$("driverName").value});
$("driverName").addEventListener("change",()=>{const t=truck();if(t){t.driver=$("driverName").value.trim();persist();drawTrucks();drawDebts()}});
["advance","hire","debtDeduction","paidAmount"].forEach(id=>$(id).addEventListener("input",calculate));
$("addScrap").onclick=()=>addItemRow("scrap");$("addBottle").onclick=()=>addItemRow("bottle");$("saveBill").onclick=saveBill;
$("resetBill").onclick=()=>{if(confirm("දැනට ඇතුළත් කළ බිල් විස්තර හිස් කරන්නද?"))resetBillForm()};
$("filterDate").onchange=renderHistory;$("filterTruck").onchange=renderHistory;$("reportMonth").onchange=renderReports;$("reportTruck").onchange=renderReports;
$("addTruck").onclick=()=>{const name=$("newTruck").value.trim(),driver=$("newDriver").value.trim();if(!name){alert("වාහන ලියාපදිංචි අංකය ඇතුළත් කරන්න.");return}if(db.trucks.some(t=>t.name.toLowerCase()===name.toLowerCase())){alert("මෙම ලොරි අංකය දැනටමත් තිබෙනවා.");return}db.trucks.push({id:uid(),name,driver});$("newTruck").value="";$("newDriver").value="";persist();drawTrucks();drawDebts();renderDashboard()};
$("addItem").onclick=()=>{const name=$("newItem").value.trim(),price=+$("newPrice").value,category=$("newCategory").value;if(!name||$("newPrice").value===""||!Number.isFinite(price)||price<0){alert("බඩු නම සහ නිවැරදි මිල ඇතුළත් කරන්න.");return}if(db.items.some(i=>i.name.toLowerCase()===name.toLowerCase())){alert("මෙම බඩු වර්ගය දැනටමත් තිබෙනවා.");return}db.items.push({id:uid(),name,price,category});$("newItem").value="";$("newPrice").value="";persist();drawPrices();refreshItemOptions()};
$("exportBtn").onclick=exportBackup;$("backupBtn").onclick=exportBackup;$("importFile").onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value=""};
if(recoveryNotice)alert(recoveryNotice);$("reportMonth").value=todayISO().slice(0,7);$("today").textContent=new Date().toLocaleDateString("si-LK",{weekday:"long",day:"numeric",month:"long",year:"numeric"});$("billDate").value=todayISO();$("filterDate").value="";drawTrucks();drawBasins();drawPrices();renderDashboard();resetBillForm();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
