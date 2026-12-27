/* Shared tariff table and pricing rules from NV Office contract generator. */
(function(root){
"use strict";
  const baseHours={
    'ИП без работников|УСН Доходы':[3,3.6,4.8],'ИП без работников|УСН Доходы-Расходы':[4.2,5.04,6.72],'ИП без работников|ПСН+нулевка':[3.6,3.6,3.6],'ИП без работников|ОСН':[0,5.4,5.4],'ИП без работников|УСН Доходы+ПСН':[4.5,5.4,7.2],'ИП без работников|УСН Доходы-Расходы+ПСН':[5.7,6.84,9.12],'ИП без работников|ОСН+ПСН':[0,0,6.6],
    'ИП с работниками|УСН Доходы':[6,7.2,9.6],'ИП с работниками|УСН Доходы-Расходы':[8.4,10.08,13.44],'ИП с работниками|ПСН+нулевка':[7.2,0,0],'ИП с работниками|ОСН':[0,10.8,10.8],'ИП с работниками|УСН Доходы+ПСН':[9,10.8,0],'ИП с работниками|УСН Доходы-Расходы+ПСН':[11.4,13.68,18.24],'ИП с работниками|ОСН+ПСН':[0,13.2,0],
    'ООО|УСН Доходы':[9,10.8,14.4],'ООО|УСН Доходы-Расходы':[12.6,15.12,20.16],'ООО|ОСН':[0,16.2,16.2]
  };
  const calcNumbers=[['extraBankAccounts','Дополнительные расчётные счета'],['kktCount','Кассы / ККТ'],['extraPatents','Дополнительные патенты'],['marketplaceCount','Договоры с маркетплейсами'],['workersRu','Работники — граждане РФ'],['foreignNoPatent','Иностранцы без патента'],['foreignWithPatent','Иностранцы с патентом'],['highlyQualified','ВКС'],['gphContractors','Подрядчики ГПХ'],['paymentOrders','Платёжные поручения в месяц'],['receipts','Поступления в месяц'],['sales','Реализации в месяц'],['advanceReports','Авансовые отчёты в месяц'],['primaryCount','Первичные документы, оформляемые нами']];
  const calcFlags=[['tradeAcquiring','Торговый эквайринг'],['internetAcquiring','Интернет-эквайринг'],['severalDirections','Несколько направлений бизнеса'],['complexBusiness','Строительство / производство / общепит'],['agentWork','Агент / посредник / комиссионер'],['marketplaces','Продажи через маркетплейсы'],['separateVat','Раздельный учёт НДС'],['exportVat','Экспорт или возмещение НДС'],['foreignPartners','Иностранные поставщики или покупатели'],['securities','Операции с ценными бумагами'],['factoring','Факторинг'],['branches','Филиалы или обособленные подразделения'],['nomenclature','Более 10 видов товаров или услуг'],['advancesOften','Частые авансовые платежи'],['loans','Кредиты, займы или гарантии'],['creditReports','Отчёты по кредитам или гарантиям'],['primaryNeed','Оформлять первичные документы за клиента']];

const hourItems=[
["extraBankAccounts",1],["kktCount",1],["tradeAcquiring",1,true],["internetAcquiring",0.5,true],["extraPatents",1.5],["marketplaceCount",1],["workersRu",.25],["foreignNoPatent",.375],["foreignWithPatent",.5],["highlyQualified",1],["gphContractors",.5]];
const opItems=[["paymentOrders",.1],["receipts",.15],["sales",.15],["advanceReports",.25]];
const coefficients={severalDirections:1.25,complexBusiness:1.35,agentWork:1.3,marketplaces:1.3,separateVat:1.15,exportVat:1.5,foreignPartners:1.25,securities:1.3,factoring:1.35,branches:1.3,nomenclature:1.1,advancesOften:1.1,loans:1.1,creditReports:1.1};
const labels=Object.fromEntries([...calcNumbers,...calcFlags]);
  function taxName(value){const clean=String(value||'').replace(/[«»]/g,'').replace(/\s+/g,' ').replace('УСН Доходы минус расходы','УСН Доходы-Расходы').replace(/ \+ /g,'+').replace(/\+НДС$/,'').trim();return clean==='ПСН'?'ПСН+нулевка':clean}

const cents=x=>Math.round(x*100)/100;
function calc(business,tax,vat,d={}){
 tax=taxName(tax);
 const vatIndex={"без НДС":0,"С НДС 5/7":1,"С НДС 0/10/20":2}[vat];
 const base=(baseHours[`${business}|${tax}`]||[])[vatIndex];
 if(!base)return null;
 const n=k=>Number(d[k]??(k==="workersRu"?d.employeeCount:k==="kktCount"?d.kktCount:k==="marketplaceCount"?d.marketplaceCount:0))||0;
 const line=([key,rate,flag])=>({key,label:labels[key],qty:flag?(d[key]?1:0):n(key),rate});
 const lines=arr=>arr.map(line).filter(v=>v.qty>0).map(v=>({...v,hours:v.qty*v.rate,cost:cents(v.qty*v.rate*2500)}));
 const additionalLines=lines(hourItems),operationLines=lines(opItems);
 // Preserve exact original expression/order incl. legacy data.
 const additional=n('extraBankAccounts')+n('kktCount')+(d.tradeAcquiring?1:0)+(d.internetAcquiring?0.5:0)+n('extraPatents')*1.5+n('marketplaceCount')+n('workersRu')*.25+n('foreignNoPatent')*.375+n('foreignWithPatent')*.5+n('highlyQualified')+n('gphContractors')*.5;
 const operations=n('paymentOrders')*.1+n('receipts')*.15+n('sales')*.15+n('advanceReports')*.25;
 const complexity=Object.entries(coefficients).filter(([k])=>d[k]).map(([key,factor])=>({key,label:labels[key],factor}));
 const coefficient=Object.entries(coefficients).reduce((v,[k,m])=>d[k]?v*m:v,1),hours=base+additional+operations,hourCost=hours*2500*coefficient,primary=d.primaryNeed?n('primaryCount')*120:0,raw=hourCost+primary,rounded=Math.ceil(raw/1000)*1000;
 const surcharge=cents(hours*2500*(coefficient-1)),rounding=cents(rounded-raw);
 const legacyRows=[{serviceName:`Базовое обслуживание (${base} ч)`,quantity:base,unitPrice:2500}];
 if(additional)legacyRows.push({serviceName:`Дополнительный объём (${additional.toFixed(3).replace(/\.?0+$/,'')} ч)`,quantity:additional,unitPrice:2500});
 if(operations)legacyRows.push({serviceName:`Операционный объём (${operations.toFixed(3).replace(/\.?0+$/,'')} ч)`,quantity:operations,unitPrice:2500});
 if(coefficient!==1)legacyRows.push({serviceName:`Коэффициенты сложности × ${coefficient.toFixed(4).replace(/0+$/,'').replace(/\.$/,'')}`,quantity:1,unitPrice:surcharge});
 if(primary)legacyRows.push({serviceName:"Оформление первичных документов",quantity:n('primaryCount'),unitPrice:120});
 if(rounded>raw)legacyRows.push({serviceName:"Округление тарифа до 1 000 ₽",quantity:1,unitPrice:rounding});
 return {business,tax,vat,base,additional,operations,hours,coefficient,complexity,additionalLines,operationLines,surcharge,primary,raw,rounded,rounding,legacyRows,primaryCount:n("primaryCount")};
}
const sectors=[["construction","Строительство"],["manufacturing","Производство"],["food","Общественное питание"],["retail","Розничная торговля"],["wholesale","Оптовая торговля"],["services","Услуги"],["transport","Транспорт / перевозки"],["rent","Аренда / недвижимость"],["marketplace","Торговля через маркетплейсы"],["agent","Агентская / посредническая деятельность"],["sport","Спорт / физкультура"],["other","Прочая деятельность"]];
function sectorFlags(primary,secondary){
 const selected=[primary,secondary].filter(s=>sectors.some(([k])=>k===s));
 return {complexBusiness:selected.some(s=>["construction","manufacturing","food"].includes(s)),severalDirections:selected.length>1,marketplaces:selected.includes("marketplace"),agentWork:selected.includes("agent")};
}
const modes={full:"Полное ведение учёта",review:"Клиент вводит первичку — проверка и консолидация",report:"Только формирование и сдача отчётности"};
const limitedFields={
 review:[["reviewHours","Проверка учёта и сверка документов"],["consolidationHours","Консолидация данных / контроль регистров"],["closingHours","Закрытие периода и налоговые расчёты"],["reportHours","Формирование и сдача отчётности"],["payrollHours","Проверка / расчёт зарплатной отчётности"],["hrHours","Кадровое делопроизводство"],["otherHours","Дополнительные согласованные работы"]],
 report:[["reportHours","Формирование и сдача отчётности"],["payrollHours","Подготовка и сдача зарплатной отчётности"]]
};
function calcLimited(mode,business,tax,vat,d={}){
 if(!Object.hasOwn(limitedFields,mode)||!business||!tax||!vat)return null;
 const lines=[];
 for(const [key,label] of limitedFields[mode]){
   const hours=Number(d[key]??0);
   if(!Number.isFinite(hours)||hours<0||hours>10000||Math.abs(hours*4-Math.round(hours*4))>1e-8)return null;
   if(hours>0)lines.push({key,label:key==="otherHours"&&String(d.otherLabel||"").trim()?String(d.otherLabel).trim():label,qty:"1",hours,cost:cents(hours*2500)});
 }
 const hours=lines.reduce((sum,r)=>sum+r.hours,0);
 if(!hours)return null;
 const complexity=d.applyComplexity?Object.entries(coefficients).filter(([k])=>d[k]).map(([key,factor])=>({key,label:labels[key],factor})):[];
 const coefficient=complexity.reduce((n,x)=>n*x.factor,1),raw=cents(hours*2500*coefficient),rounded=Math.ceil(raw/1000)*1000,surcharge=cents(hours*2500*(coefficient-1));
 return {serviceMode:mode,business,tax:taxName(tax),vat,hours,base:0,additional:0,operations:0,coefficient,complexity,surcharge,primary:0,primaryCount:0,raw,rounded,rounding:cents(rounded-raw),limitedLines:lines};
}
const api={baseHours,calcNumbers,calcFlags,coefficients,calc,taxName,modes,limitedFields,calcLimited,sectors,sectorFlags};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.NVTariffEngine=api;
})(typeof globalThis!=="undefined"?globalThis:this);

