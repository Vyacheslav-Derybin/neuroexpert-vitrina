/* Arsenal Engineer: autonomous, catalog-only, no requests or model claims. */
(function(){
'use strict';
const catalog=window.CATALOG;
const norm=s=>String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,'');
const catRules=[
['Компаунды',/компаунд|залив|электроизоляц|диэлектр|трансформатор|поттинг/i],
['Герметики',/гермет|шов|уплотн|остеклен|окн|стеклопак|скле|клей/i],
['Полы',/пол[ыаов\s]|покрыти[ея]|грунтовк|налив/i],
['Разделительные смазки',/смазк|разделитель|отделен.*форм|снять.*форм/i]
];
const counts=Object.fromEntries(catRules.map(([name])=>[name,catalog.filter(p=>p.category===name).length]));
const pkg=p=>['confirmed','weight_only'].includes(p.packagingStatus)&&p.packaging?p.packaging:'уточняется у менеджера';
const line=p=>p.name+' — '+p.category+'. Фасовка: '+pkg(p)+(p.colors?'. Цвет: '+p.colors:'')+'.';
const safeNote='Это предварительный подбор, не техническое заключение. Проверьте актуальные ТДС, паспорт безопасности и условия применения со специалистом.';
function detectProducts(q){
 const expanded=String(q||"").replace(/(ВИЛАДЕКС|АДВАФЛЕКС|АДВ|ВИЛАД)([\s-]*[0-9][0-9а-яa-z.-]*)(\s*(?:и|\/|,|или)\s*)([0-9][0-9а-яa-z.-]*)/giu,"$1$2$3$1 $4");
 const hay=norm(expanded); const candidates=[];
 catalog.forEach(p=>p.name.split('/').forEach(alias=>{
  const key=norm(alias);if(key.length<4)return;
  for(let i=hay.indexOf(key);i>=0;i=hay.indexOf(key,i+key.length))candidates.push({p,i,key});
 }));
 candidates.sort((a,b)=>b.key.length-a.key.length||a.i-b.i);const spans=[];const found=[];
 for(const a of candidates){if(spans.some(s=>a.i<s[1]&&a.i+a.key.length>s[0]))continue;spans.push([a.i,a.i+a.key.length]);if(!found.includes(a.p))found.push(a.p);}
 return found;
}
function reply(q,ctx={}){
 const text=String(q||'').trim();
 if(!text)return {text:'Напишите задачу или марку материала.',ids:[],type:'empty'};
 if(/смеш|перемеш|разбав|дозиров|рецепт|пропорц|отвердител|нагрев|температур[а-я]*\s+отвержд/i.test(text))return {text:'Не могу безопасно указать пропорции, режим отверждения или инструкции по работе с химическим составом: актуальные паспорта и ТДС в этом демо не представлены. Следуйте документации производителя и требованиям специалиста. Могу найти карточку товара без подмены инструкции.',ids:detectProducts(text).map(p=>p.id),type:'safety'};
 if(/достав|налич|стоим|цен[ауы]|срок|оплат|купить/i.test(text))return{type:'commercial',ids:detectProducts(text).map(p=>p.id),text:'Актуальные цены, остатки, условия доставки и сроки в переданном каталоге отсутствуют. Не обещаю их. Укажите марку, количество и город доставки в локальном брифе для сверки с поставщиком.'};
 let hits=detectProducts(text);
 if(!hits.length&&ctx.productId&&/этот|этого|другой|аналоги|альтернатив/i.test(text))hits=catalog.filter(p=>p.id===ctx.productId);
 if(hits.length){
  const compare=/сравн/i.test(text)||hits.length>1;
  return {type:compare?'compare':'product',ids:hits.map(p=>p.id),text:(compare?'В каталоге найдены следующие позиции; сравнение только по представленным данным.':'В каталоге есть эта позиция:')+'\n'+hits.map(line).join('\n')+'\n'+safeNote};
 }
 if(/сравн/i.test(text))return{type:'clarify',ids:[],text:'Напишите точные марки двух продуктов, например «ВИЛАДЕКС 25 и ВИЛАДЕКС 60». Сравню категории, доступные фасовки и цвета. Неподтверждённые характеристики не буду выдумывать.'};
 if(/категори|групп[аы]|ассортимент|каталог|все товары/i.test(text))return{type:'categories',ids:[],text:'В каталоге 40 материалов:\n'+Object.entries(counts).map(([k,v])=>k+' — '+v).join('\n')+'\nВыберите направление или назовите марку.'};
 const cats=catRules.filter(([,re])=>re.test(text)).map(([name])=>name);
 if(cats.length){
  const matches=catalog.filter(p=>cats.includes(p.category)).slice(0,4);
  return{type:'category',category:cats.length===1?cats[0]:null,ids:matches.map(p=>p.id),text:'По ключевым словам можно начать с '+cats.join(' / ')+'. Это кандидаты из каталога, не подтверждение применимости.\n'+matches.map(line).join('\n')+'\nУточните материал основания, условия эксплуатации, требования и объём. '+safeNote};
 }
 if(/привет|здравств|добрый/i.test(text))return{type:'greeting',ids:[],text:'Здравствуйте! Я локальный демо-инженер Арсенала. Помогу найти материал, сравнить имеющиеся сведения или составить бриф. Какие условия задачи?'};
 return{type:'clarify',ids:[],text:'Для предварительного подбора уточните: что нужно сделать (герметизация, заливка, покрытие пола или разделение форм), какое основание и среда эксплуатации, требования к нагрузке и планируемый объём. Можно назвать точную марку. '+safeNote};
}
window.ArsenalEngineer={reply,counts,detectProducts};
const root=document.getElementById('agw');if(!root)return;
const panel=root.querySelector('.agw-panel'), launch=root.querySelector('.agw-launch'), close=root.querySelector('.agw-close'), log=document.getElementById('ars-engineer-log'), quick=document.getElementById('ars-engineer-quick'), input=document.getElementById('ars-engineer-input'), body=document.getElementById('ars-engineer-body');
let context={},lastTask='',lastFocus=null;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
function step(n){root.querySelectorAll('[data-agw-step]').forEach(x=>x.classList.toggle('is-on',Number(x.dataset.agwStep)===n));}
function open(product){lastFocus=document.activeElement;panel.hidden=false;launch.hidden=true;launch.setAttribute('aria-expanded','true');root.dataset.state='open';if(product){context.productId=Number(product);const p=catalog.find(x=>x.id===context.productId);if(p)send('Расскажи о '+p.name);}input.focus();}
function shut(){panel.hidden=true;launch.hidden=false;launch.setAttribute('aria-expanded','false');root.dataset.state='closed';if(lastFocus?.isConnected&&lastFocus!==document.body)lastFocus.focus();else launch.focus();}
function chip(box,txt,fn,primary=false){const b=el('button','agw-chip'+(primary?' agw-chip--primary':''),txt);b.type='button';b.addEventListener('click',fn);box.append(b);return b;}
function updateScroll(){body.scrollTop=body.scrollHeight;}
function appendAgent(r){const row=el('div','agw-msg agw-msg--agent agw-msg--noface'), b=el('div','agw-msg-body');b.append(el('p','agw-msg-who','ИИ-инженер · локальный режим'),el('p','agw-msg-text',r.text));
 if(r.ids?.length){for(const id of r.ids){const p=catalog.find(x=>x.id===id);if(!p)continue;const card=el('div','ars-chat-card');const pic=el('img');pic.src=p.thumbs['400'].webp.slice(1);pic.alt=p.alt;pic.loading='lazy';const info=el('div','ars-chat-card-info');info.append(el('strong','',p.name),el('small','',p.category));const actions=el('div','agw-chips');chip(actions,'Карточка',()=>{shut();window.arsenalAction('#product-'+id)});chip(actions,'В подбор',e=>{},true).addEventListener('click',e=>{window.arsenalAddProduct(id);e.currentTarget.textContent='В подборе ✓';e.currentTarget.disabled=true});info.append(actions);card.append(pic,info);b.append(card);}}
 const chips=el('div','agw-chips');
 if(r.type==='categories')Object.keys(counts).forEach(name=>chip(chips,name,()=>send(name)));
 if(r.category)chip(chips,'Все из категории',()=>{shut();window.arsenalFilterCategory(r.category)});
 if(r.type!=='greeting'&&r.type!=='empty'){chip(chips,'Перейти к брифу',()=>{step(3);shut();window.arsenalEngineerBrief(lastTask)},true);}
 if(chips.childNodes.length)b.append(chips);row.append(b);log.append(row);updateScroll();
}
function reset(){log.replaceChildren();context={};lastTask='';quick.hidden=false;step(1);appendAgent({text:'Здравствуйте! Я ИИ-инженер Арсенала в локальном демо-режиме. Задайте вопрос о 40 материалах, подберите направление или сравните сведения. Я не отправляю заявки и не заменяю технический паспорт.',type:'greeting',ids:[]});}
function send(text){text=String(text||'').trim().slice(0,1000);if(!text){input.focus();return;}const r=reply(text,context);if(r.type==='category'||r.type==='clarify'||r.type==='product'||r.type==='compare'||r.type==='commercial')lastTask=text;
 log.append(el('div','agw-msg agw-msg--user',text));quick.hidden=true;input.value='';step(2);appendAgent(r);input.focus();}
launch.addEventListener('click',()=>open());close.addEventListener('click',shut);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();shut()}});
document.getElementById('ars-engineer-send').addEventListener('click',()=>send(input.value));input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(input.value)}});
quick.addEventListener('click',e=>{const b=e.target.closest('[data-engineer-question]');if(b)send(b.dataset.engineerQuestion)});
document.getElementById('ars-engineer-reset').addEventListener('click',reset);
window.arsenalEngineerOpen=open;reset();
})();