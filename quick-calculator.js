(function(){
"use strict";
const E=window.NVTariffEngine, form=document.getElementById("calcForm"), out=document.getElementById("breakdown");
const $=id=>document.getElementById(id);
const f=k=>form.elements.namedItem(k);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>new Intl.NumberFormat("ru-RU",{minimumFractionDigits:0,maximumFractionDigits:2}).format(n)+" ₽";
const num=n=>new Intl.NumberFormat("ru-RU",{maximumFractionDigits:4}).format(n);
const fmtDate=s=>s?s.split("-").reverse().join("."):"по согласованию";
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const taxLabels={"УСН Доходы":"УСН «Доходы»","УСН Доходы-Расходы":"УСН «Доходы минус расходы»","ПСН+нулевка":"ПСН (с нулевой отчётностью)","ОСН":"ОСН","УСН Доходы+ПСН":"УСН «Доходы» + ПСН","УСН Доходы-Расходы+ПСН":"УСН «Доходы минус расходы» + ПСН","ОСН+ПСН":"ОСН + ПСН"};
const ops=["paymentOrders","receipts","sales","advanceReports","primaryCount"];
const flags=["tradeAcquiring","internetAcquiring"];
const numberField=([key,label])=>'<label class="field">'+esc(label)+'<input type="number" min="0" max="1000000" step="1" name="'+key+'" value="0" inputmode="numeric"></label>';
const flagField=([key,label])=>'<label class="check"><input type="checkbox" name="'+key+'">'+esc(label)+'</label>';
$("numbers").innerHTML=E.calcNumbers.filter(([k])=>!ops.includes(k)).map(numberField).join("");
$("operations").innerHTML=E.calcNumbers.filter(([k])=>ops.includes(k)).map(numberField).join("");
$("paymentFlags").innerHTML=E.calcFlags.filter(([k])=>flags.includes(k)).map(flagField).join("");
$("complexity").innerHTML=E.calcFlags.filter(([k])=>Object.hasOwn(E.coefficients,k)).map(flagField).join("");
$("primaryFlags").innerHTML=E.calcFlags.filter(([k])=>k==="primaryNeed").map(flagField).join("");
const sectorOptions=E.sectors.map(([key,label])=>'<option value="'+esc(key)+'">'+esc(label)+'</option>').join("");
$("sector").innerHTML='<option value="">Не выбрано</option>'+sectorOptions;
$("sectorSecondary").innerHTML='<option value="">Нет</option>'+sectorOptions;
const autoLabels={complexBusiness:"Стройка / производство / общепит",severalDirections:"Несколько направлений",marketplaces:"Маркетплейсы",agentWork:"Посредническая деятельность"};
let autoActive={},beforeAuto={};
function syncSector(){
 const a=E.sectorFlags(f("sector").value,f("sectorSecondary").value);
 for(const [key,on] of Object.entries(a)){
   const box=f(key);if(!box)continue;
   if(on){if(!autoActive[key])beforeAuto[key]=box.checked;box.checked=true;box.disabled=true;}
   else if(autoActive[key]){box.checked=!!beforeAuto[key];box.disabled=false;}
   autoActive[key]=on;
 }
 const list=Object.keys(a).filter(k=>a[k]);
 const apply=f("serviceMode").value==="full"||f("applyComplexity").checked;
 const words=list.map(k=>autoLabels[k]+" × "+num(E.coefficients[k])).join("; ");
 const product=list.reduce((v,k)=>v*E.coefficients[k],1);
 $("sectorHint").textContent=words?(apply?"Автоматически: "+words+". Общий отраслевой коэффициент × "+num(product)+".":"Выбрано: "+words+". В этом режиме коэффициенты не начисляются, пока не включена галочка в разделе «Коэффициенты сложности»."):(f("sector").value?"По выбранной отрасли повышающий коэффициент не установлен. Другие условия можно указать отдельно.":"Выберите отрасль — коэффициенты появятся автоматически.");
}
function choices(){
 const before=f("tax").value;
 f("tax").innerHTML='<option value="">Выберите режим</option>'+Object.keys(E.baseHours).filter(k=>k.startsWith(f("business").value+"|")).map(k=>k.split("|")[1]).map(t=>'<option value="'+esc(t)+'">'+esc(taxLabels[t]||t)+'</option>').join("");
 if([...f("tax").options].some(o=>o.value===before))f("tax").value=before;
}
function data(){
 const d={};
 E.calcNumbers.forEach(([k])=>d[k]=Number(f(k).value)||0);
 E.calcFlags.forEach(([k])=>d[k]=f(k).checked);
 return d;
}
const modeHints={full:"Полный тариф: базовые трудозатраты и объём операций из действующей таблицы NV Office.",review:"Первичную документацию вводит бухгалтер клиента. Мы проверяем, консолидируем данные, закрываем период и формируем отчётность. Оплата — только за наши нормо-часы.",report:"Клиент самостоятельно ведёт и закрывает учёт, передаёт готовые проверенные данные. Мы формируем и сдаём согласованную отчётность."};
let currentMode=null,modeValues={},modeScopes={};
function limitedData(){
 const mode=f("serviceMode").value,d={};
 (E.limitedFields[mode]||[]).forEach(([key])=>d[key]=f(key)?.value||"");
 d.otherLabel=f("otherLabel").value||"";
 return d;
}
function renderMode(){
 const next=f("serviceMode").value;
 if(next===currentMode)return;
 if(currentMode){modeScopes[currentMode]={manual:manualScope,text:f("scope").value};if(currentMode!=="full"){const d={otherLabel:f("otherLabel").value};E.limitedFields[currentMode].forEach(([key])=>d[key]=f(key)?.value||"");modeValues[currentMode]=d;}}
 currentMode=next;
 const full=next==="full";
 ["fullVolume","fullOperations","hrSelect"].forEach(id=>$(id).classList.toggle("hide",!full));
 $("limitedCard").classList.toggle("hide",full);$("limitedComplexityFlag").classList.toggle("hide",full);
 $("otherLabelField").classList.toggle("hide",next!=="review");
 $("modeHint").textContent=modeHints[next];
 $("limitedHours").innerHTML=(E.limitedFields[next]||[]).map(([k,label])=>'<label class="field">'+esc(label)+', ч/мес<input type="number" min="0" max="10000" step="0.25" name="'+esc(k)+'" placeholder="0" value="'+esc(modeValues[next]?.[k]||"")+'"></label>').join("");
 f("otherLabel").value=modeValues[next]?.otherLabel||"";
 manualScope=!!modeScopes[next]?.manual;
 if(manualScope)f("scope").value=modeScopes[next].text;
 refreshScope();
}
function scopeDefault(d){
 const mode=f("serviceMode").value;
 if(mode!=="full"){
   const ld=limitedData(),a=[mode==="review"?"Первичные документы в учётную программу вносит бухгалтер клиента. НВ.БУХ не выполняет повторный ввод.":"Клиент ведёт бухгалтерский и налоговый учёт, самостоятельно закрывает период и предоставляет готовые проверенные данные."];
   (E.limitedFields[mode]||[]).forEach(([k,label])=>{if(Number(ld[k])>0)a.push((k==="otherHours"&&ld.otherLabel.trim()?ld.otherLabel.trim():label)+".")});
   if(mode==="report")a.push("Проверка полноты первичных документов, сверки учёта и закрытие периода в стоимость не входят.");
   return a.join("\n");
 }
 const label=taxLabels[f("tax").value]||"выбранному налоговому режиму";
 const a=["Бухгалтерское и налоговое сопровождение по режиму: "+label+".","Ведение обязательных налоговых регистров, расчёт налогов и подготовка обязательной отчётности в согласованном объёме.","Контроль сроков сдачи отчётности и информирование о сроках и суммах обязательных платежей.","Обработка банковских выписок (количество расчётных счетов: "+(d.extraBankAccounts+1)+")."];
 if(f("tax").value.includes("ПСН"))a.push("Ведение книг учёта доходов, контроль лимитов и сроков (количество патентов: "+(d.extraPatents+1)+").");
 if(d.kktCount)a.push("Обработка отчётов ККТ: "+d.kktCount+".");
 if(d.tradeAcquiring||d.internetAcquiring)a.push("Обработка и сверка "+[d.tradeAcquiring?"торгового":null,d.internetAcquiring?"интернет-":null].filter(Boolean).join(" и ")+" эквайринга.");
 if(d.marketplaceCount)a.push("Учёт по договорам с маркетплейсами: "+d.marketplaceCount+".");
 const workers=d.workersRu+d.foreignNoPatent+d.foreignWithPatent+d.highlyQualified;
 if(workers||f("business").value==="ИП с работниками")a.push("Расчёт заработной платы, НДФЛ и страховых взносов, зарплатная отчётность"+(workers?" (численность сотрудников: "+workers+")":"")+".");
 if(d.gphContractors)a.push("Расчёты и отчётность по договорам ГПХ: "+d.gphContractors+".");
 if(d.paymentOrders)a.push("Обработка платёжных поручений: "+d.paymentOrders+" в месяц.");
 if(d.receipts)a.push("Обработка поступлений: "+d.receipts+" в месяц.");
 if(d.sales)a.push("Учёт реализаций: "+d.sales+" в месяц.");
 if(d.advanceReports)a.push("Авансовые отчёты: "+d.advanceReports+" в месяц.");
 if(d.primaryNeed&&d.primaryCount)a.push("Оформление первичных документов: "+d.primaryCount+" в месяц.");
 if(f("hr").value==="yes")a.push("Кадровое делопроизводство в согласованном объёме.");
 return a.join("\n");
}
let manualScope=false,model=null;
function refreshScope(){if(!manualScope)f("scope").value=scopeDefault(data())}
function setButtons(on){["download","share","print"].forEach(k=>$(k).disabled=!on)}
function fail(s){model=null;$("invalid").textContent=s;$("invalid").classList.remove("hide");$("price").textContent="—";$("standard").textContent="Расчёт не сформирован";out.textContent="Уточните параметры.";setButtons(false)}
function recalc(){
 const serviceMode=f("serviceMode").value;renderMode();syncSector();const d=data();refreshScope();
 const business=f("business").value,tax=f("tax").value,vat=f("vat").value;
 if(!tax)return fail("Выберите систему налогообложения.");
 if(f("sectorSecondary").value&&!f("sector").value)return fail("Выберите основное направление деятельности.");
 if(!f("consult").validity.valid)return fail("Уточните количество консультационных часов.");
 let r,rows;
 if(serviceMode==="full"){
   const bad=E.calcNumbers.find(([k])=>!f(k).validity.valid||d[k]<0||!Number.isInteger(d[k]));
   if(bad)return fail("Проверьте количество: "+bad[1]+".");
   if(business==="ИП без работников"&&(d.workersRu+d.foreignNoPatent+d.foreignWithPatent+d.highlyQualified)>0)return fail("Выберите ИП с работниками или исправьте численность.");
   if(d.primaryNeed&&!d.primaryCount)return fail("Укажите количество оформляемых нами первичных документов.");
   r=E.calc(business,tax,vat,d);
   if(!r)return fail("Данная комбинация формы бизнеса, налогового режима и НДС отсутствует в утверждённой тарифной таблице. Выберите другой вариант; стоимость не придумана.");
   rows=[{label:"Базовое обслуживание — "+(taxLabels[tax]||tax),qty:"1",hours:r.base,cost:r.base*2500},...r.additionalLines,...r.operationLines];
   if(r.coefficient!==1)rows.push({label:"Сложность: "+r.complexity.map(x=>x.label+" × "+num(x.factor)).join("; "),qty:"× "+num(r.coefficient),cost:r.surcharge});
   if(r.primary)rows.push({label:"Оформление первичных документов",qty:r.primaryCount,cost:r.primary});
 }else{
   const ld=limitedData();
   const bad=E.limitedFields[serviceMode].find(([k])=>!f(k).validity.valid);
   if(bad)return fail("Уточните нормо-часы: "+bad[1]+". Шаг 0,25 часа.");
   if(Number(ld.reportHours)<=0)return fail("Укажите нормо-часы на формирование и сдачу отчётности.");
   if(Number(ld.otherHours)>0&&!ld.otherLabel.trim())return fail("Укажите название дополнительных работ.");
   r=E.calcLimited(serviceMode,business,tax,vat,{...ld,...Object.fromEntries(Object.keys(E.coefficients).map(k=>[k,d[k]])),applyComplexity:f("applyComplexity").checked});
   if(!r)return fail("Укажите фактические нормо-часы; стоимость без них не рассчитывается.");
   rows=[...r.limitedLines];if(r.coefficient!==1)rows.push({label:"Сложность: "+r.complexity.map(x=>x.label+" × "+num(x.factor)).join("; "),qty:"× "+num(r.coefficient),cost:r.surcharge});
 }
 const mode=f("discountType").value,val=Number(f("discountValue").value)||0;
 f("discountValue").disabled=mode==="none";
 if(mode!=="none"&&(!f("discountValue").validity.valid||val<0||!Number.isFinite(val)))return fail("Проверьте значение скидки.");
 if(mode==="percent"&&val>100)return fail("Скидка не может превышать 100%.");
 if(mode==="fixed"&&val>r.rounded)return fail("Скидка больше стандартного тарифа.");
 if(mode==="price"&&(val<=0||val>r.rounded))return fail("Согласованная цена должна быть больше 0 и не выше стандартного тарифа.");
 const final=Math.round((mode==="percent"?r.rounded*(1-val/100):mode==="fixed"?r.rounded-val:mode==="price"?val:r.rounded)*100)/100;
 if(final<=0)return fail("Итоговая стоимость должна быть положительной.");

 const sum=rows.reduce((s,x)=>s+x.cost,0),round=Math.round((r.rounded-sum)*100)/100;
 if(Math.abs(round)>.0001)rows.push({label:"Округление тарифа",qty:"",cost:round});
 const disc=Math.round((r.rounded-final)*100)/100;
 model={r,d,rows,final,disc,serviceMode};
 $("invalid").classList.add("hide");$("price").textContent=money(final);
 $("standard").textContent=(serviceMode==="full"?"Стандартный тариф: ":"Расчётный тариф по часам: ")+money(r.rounded)+(disc?" · скидка "+money(disc):"");
 out.innerHTML='<table><thead><tr><th>Услуга</th><th class="num">Объём</th><th class="num">Часы</th><th class="num">Сумма</th></tr></thead><tbody>'+rows.map(v=>'<tr><td>'+esc(v.label)+'</td><td class="num">'+esc(v.qty)+'</td><td class="num">'+(v.hours==null?"—":num(v.hours))+'</td><td class="num">'+money(v.cost)+'</td></tr>').join("")+'<tr class="total"><td colspan="3">Тариф до скидки</td><td class="num">'+money(r.rounded)+'</td></tr>'+(disc?'<tr><td colspan="3">Скидка</td><td class="num">−'+money(disc)+'</td></tr>':"")+'<tr class="total"><td colspan="3">Ежемесячно</td><td class="num">'+money(final)+'</td></tr></tbody></table>';
 setButtons(true);
}
function getOffer(){
 if(!model)return null;const m=model,scope=f("scope").value.trim().split(/\n+/).map(s=>s.trim()).filter(Boolean),consult=Number(f("consult").value)||0;
 const scopeLines=scope.length?scope:["Перечень услуг уточняется при согласовании предложения."];
 const profile=[["Клиент",f("client").value.trim()||"по согласованию"],["Форма бизнеса",m.r.business],["Режим обслуживания",E.modes[m.serviceMode]],["Налоговый режим",taxLabels[m.r.tax]||m.r.tax],["Категория НДС",f("vat").selectedOptions[0].textContent],["Начало обслуживания",fmtDate(f("start").value)]];
 const selectedSectors=[f("sector").value,f("sectorSecondary").value].filter(Boolean).map(k=>E.sectors.find(([id])=>id===k)?.[1]).filter(Boolean);const industry=[...selectedSectors,f("directions").value.trim()].filter(Boolean).join("; ");if(industry)profile.push(["Вид деятельности",industry]);
 if(m.serviceMode==="full")profile.push(["Банковские счета",String(m.d.extraBankAccounts+1)],["ККТ",String(m.d.kktCount)],["Кадровые услуги",f("hr").selectedOptions[0].textContent]);
 return {...m,profile,scopeLines,date:fmtDate(f("date").value),client:f("client").value.trim(),letterhead:f("letterhead").value.trim(),consult,terms:f("terms").value.trim(),detail:f("detail").checked,reason:f("discountReason").value.trim()};
}
function renderPrint(o){
 const detail=o.detail?'<h2>Расшифровка стоимости</h2><table><thead><tr><th>Услуга</th><th>Объём</th><th class="num">Стоимость</th></tr></thead><tbody>'+o.rows.map(v=>'<tr><td>'+esc(v.label)+'</td><td>'+esc(v.qty)+'</td><td class="num">'+money(v.cost)+'</td></tr>').join("")+'</tbody></table>':"";
 $("printable").innerHTML='<div class="brandprint">НВ.БУХ <small style="font:12pt Arial">Бухгалтерский аутсорсинг</small></div>'+(o.letterhead?'<p>'+esc(o.letterhead)+'</p>':"")+'<p>Дата: '+esc(o.date)+'</p><h1>Коммерческое предложение</h1><p>Предварительный расчёт стоимости бухгалтерского обслуживания</p><table>'+o.profile.map(x=>'<tr><td><b>'+esc(x[0])+'</b></td><td>'+esc(x[1])+'</td></tr>').join("")+'</table><div class="printprice">Ежемесячная стоимость: '+money(o.final)+'</div><p>Тариф до скидки: '+money(o.r.rounded)+(o.disc?' · Индивидуальная скидка: '+money(o.disc):"")+(o.disc&&o.reason?'\nОснование: '+esc(o.reason):"")+'</p><h2>Включённые услуги</h2><ul>'+o.scopeLines.map(s=>'<li>'+esc(s)+'</li>').join("")+'</ul>'+detail+'<h2>Консультации</h2><p>Включено консультационных часов: <b>'+o.consult+'</b> в месяц. Сверх этого объёма консультации оплачиваются отдельно по предварительному согласованию. Рабочие уточнения для оказания согласованных услуг не являются платными консультациями.</p><h2>Условия обслуживания</h2><p>'+esc(o.terms)+'</p><p>Предложение предварительное, не является договором. Окончательный объём и условия согласовываются сторонами.</p>';
}
function makePDF(o){
 const W=1240,H=1754,M=88,B=H-105,pages=[];let canvas,ctx,y;
 const green="#214d3d",ink="#23352e",muted="#53685d",line="#dce4df"; const rub=n=>money(n).replace("₽","руб.");
 function page(){
   canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,W,H);pages.push(canvas);
   ctx.fillStyle="#163935";if(ctx.roundRect){ctx.beginPath();ctx.roundRect(M,42,76,76,15);ctx.fill()}else ctx.fillRect(M,42,76,76);ctx.font="bold 40px Georgia, serif";ctx.fillStyle="#fff";ctx.textAlign="center";ctx.fillText("НВ",M+38,94);ctx.textAlign="left";ctx.font="bold 44px Georgia, serif";ctx.fillStyle=green;ctx.fillText("НВ.БУХ",M+95,100);ctx.font="24px Arial";ctx.fillText("Бухгалтерский аутсорсинг",M+350,100);
   ctx.strokeStyle=green;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(M,125);ctx.lineTo(W-M,125);ctx.stroke();y=161;
 }
 function ensure(h){if(y+h>B){page();}}
 function wrap(text,max, font){
   ctx.font=font;let out=[];
   String(text).split("\n").forEach(s=>{let cur="";for(let word of s.split(/\s+/)){if(!word)continue;while(ctx.measureText(word).width>max){let cut=word.length;while(cut>1&&ctx.measureText(word.slice(0,cut)).width>max)cut--;if(cur){out.push(cur);cur=""}out.push(word.slice(0,cut));word=word.slice(cut)}const next=cur?cur+" "+word:word;if(ctx.measureText(next).width>max&&cur){out.push(cur);cur=word}else cur=next;}out.push(cur);});return out;
 }
 function paragraph(text,{size=25,bold=false,color=ink,indent=0,gap=12}={}){
   const font=(bold?"bold ":"")+size+"px Arial",lh=Math.round(size*1.42),ls=wrap(text,W-2*M-indent,font);
   for(const l of ls){ensure(lh);ctx.font=font;ctx.fillStyle=color;ctx.fillText(l,M+indent,y+size);y+=lh;}y+=gap;
 }
 function heading(t){ensure(170);y+=14;paragraph(t,{size:31,bold:true,color:green,gap:12});}
 function row(label,value,detail=false){
   const font="24px Arial",left=detail?770:320,right=W-2*M-left-30;
   const a=wrap(label,left,font),b=wrap(value,right,font),h=Math.max(a.length,b.length)*34+20;
   ensure(h);ctx.font=font;ctx.fillStyle=muted;a.forEach((v,i)=>ctx.fillText(v,M,y+25+i*34));ctx.fillStyle=ink;if(detail)ctx.textAlign="right";b.forEach((v,i)=>ctx.fillText(v,detail?W-M:M+left+30,y+25+i*34));ctx.textAlign="left";y+=h;ctx.strokeStyle=line;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(M,y-7);ctx.lineTo(W-M,y-7);ctx.stroke();
 }
 page();
 if(o.letterhead)paragraph(o.letterhead,{size:22,color:muted,gap:10});
 paragraph("Дата: "+o.date,{size:22,color:muted,gap:6});
 paragraph("Коммерческое предложение",{size:43,bold:true,color:green,gap:4});
 paragraph("Предварительный расчёт стоимости бухгалтерского обслуживания",{size:25,color:muted,gap:20});
 o.profile.forEach(x=>row(x[0],x[1]));y+=18;
 ensure(153);ctx.fillStyle="#edf5ee";ctx.fillRect(M,y,W-2*M,142);ctx.font="25px Arial";ctx.fillStyle=green;ctx.fillText("Ежемесячная стоимость",M+24,y+39);ctx.font="bold 47px Arial";ctx.fillText(rub(o.final),M+24,y+106);y+=164;
 paragraph("Тариф до скидки: "+rub(o.r.rounded)+(o.disc?"   •   Индивидуальная скидка: "+rub(o.disc):""),{size:24});
 if(o.disc&&o.reason)paragraph("Основание скидки: "+o.reason,{size:23,color:muted});
 heading("Включённые услуги");o.scopeLines.forEach(s=>paragraph("• "+s,{indent:6,size:24,gap:6}));
 if(o.detail){heading("Расшифровка стоимости");o.rows.forEach(v=>row(v.label+(v.qty!==""?"  ("+v.qty+")":""),rub(v.cost),true));y+=10;}
 heading("Консультации");paragraph("Включено консультационных часов: "+o.consult+" в месяц.",{bold:true,size:25});paragraph("Консультации сверх указанного лимита оплачиваются отдельно по предварительному согласованию. Рабочие уточнения для оказания согласованных услуг не являются платными консультациями.",{size:24});
 heading("Условия обслуживания");paragraph(o.terms||"Окончательные условия согласовываются сторонами.",{size:24});
 paragraph("Предложение предварительное, не является договором. Окончательный объём и условия согласовываются сторонами.",{size:22,color:muted});
 const enc=new TextEncoder(),chunks=[],offset=[0];let length=0;
 function add(v){const a=typeof v==="string"?enc.encode(v):v;chunks.push(a);length+=a.length}
 function obj(i,parts){offset[i]=length;add(i+" 0 obj\n");parts.forEach(add);add("\nendobj\n")}
 add("%PDF-1.4\n%");add(new Uint8Array([0xe2,0xe3,0xcf,0xd3,10]));
 obj(1,["<< /Type /Catalog /Pages 2 0 R >>"]);
 obj(2,["<< /Type /Pages /Count "+pages.length+" /Kids ["+pages.map((c,i)=>(3+i*3)+" 0 R").join(" ")+"] >>"]);
 pages.forEach((c,i)=>{
   const pctx=c.getContext("2d");pctx.font="20px Arial";pctx.fillStyle=muted;pctx.fillText("НВ.БУХ  •  Предварительное предложение",M,H-55);pctx.textAlign="right";pctx.fillText((i+1)+" / "+pages.length,W-M,H-55);pctx.textAlign="left";
   const n=3+i*3,binary=atob(c.toDataURL("image/jpeg",.92).split(",")[1]),bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0)),content="q 595.28 0 0 841.89 0 0 cm /Im0 Do Q\n";
   obj(n,["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 "+(n+1)+" 0 R >> >> /Contents "+(n+2)+" 0 R >>"]);
   obj(n+1,["<< /Type /XObject /Subtype /Image /Width "+W+" /Height "+H+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+bytes.length+" >>\nstream\n",bytes,"\nendstream"]);
   obj(n+2,["<< /Length "+enc.encode(content).length+" >>\nstream\n"+content+"endstream"]);
 });
 const xref=length;add("xref\n0 "+offset.length+"\n0000000000 65535 f \n");for(let i=1;i<offset.length;i++)add(String(offset[i]).padStart(10,"0")+" 00000 n \n");add("trailer\n<< /Size "+offset.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF");
 return new Blob(chunks,{type:"application/pdf"});
}
const filename=o=>"КП_НВ.БУХ_"+(o.client||"предварительное").replace(/[^\p{L}\p{N}\-_.]+/gu,"_").slice(0,80)+".pdf";
function download(o,blob){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename(o);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
$("download").onclick=()=>{const o=getOffer();if(o){try{download(o,makePDF(o))}catch(e){alert("Не удалось сформировать PDF. Используйте «Печать / PDF».")}}};
$("share").onclick=async()=>{const o=getOffer();if(!o)return;try{const blob=makePDF(o),file=new File([blob],filename(o),{type:"application/pdf"});if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:"Коммерческое предложение НВ.БУХ"});else download(o,blob);}catch(e){if(e.name!=="AbortError")alert("Не удалось поделиться. Нажмите «Скачать PDF».")}};
$("print").onclick=()=>{const o=getOffer();if(o){renderPrint(o);window.print()}};
$("scopeAuto").onclick=()=>{manualScope=false;refreshScope();recalc()};
$("reset").onclick=()=>{if(!confirm("Очистить текущий расчёт?"))return;const brand=f("letterhead").value,remember=f("rememberBrand").checked;form.reset();Object.keys(autoActive).forEach(k=>{f(k).disabled=false;f(k).checked=false});autoActive={};beforeAuto={};currentMode=null;modeValues={};modeScopes={};f("letterhead").value=brand;f("rememberBrand").checked=remember;f("date").value=today();manualScope=false;choices();recalc();};
form.addEventListener("submit",e=>e.preventDefault());
document.addEventListener("input",e=>{if(e.target.form!==form)return;if(e.target.name==="scope")manualScope=true;recalc()});
document.addEventListener("change",e=>{if(e.target.form!==form)return;if(e.target.name==="business")choices();if(e.target.name==="scope")manualScope=true;recalc()});
const brandKey="nv.office.offer.letterhead";
function saveBrand(){try{if(f("rememberBrand").checked)localStorage.setItem(brandKey,f("letterhead").value);else localStorage.removeItem(brandKey)}catch{}}
try{const saved=localStorage.getItem(brandKey);if(saved!==null){f("letterhead").value=saved;f("rememberBrand").checked=true}}catch{}
$("letterheadFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;if(file.size>30000){alert("Выберите небольшой текстовый файл с реквизитами.");return}f("letterhead").value=await file.text();saveBrand();recalc()});
f("rememberBrand").addEventListener("change",saveBrand);f("letterhead").addEventListener("input",saveBrand);
f("date").value=today();choices();refreshScope();recalc();
})();
