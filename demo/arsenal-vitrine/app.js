'use strict';
const display=window.ARSENAL_DISPLAY;
const products=display.order.map(id=>window.CATALOG.find(p=>p.id===id));
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const local=path=>String(path||'').replace(/^\//,'');
const displayCover=p=>display.covers[p.id]||p.thumbs['400'].webp;
const byId=id=>products.find(p=>p.id===Number(id));
const packaging=p=>((p.packagingStatus==='confirmed'||p.packagingStatus==='weight_only')&&p.packaging)?p.packaging:'Уточняется у менеджера';
const status=p=>({confirmed:'Подтверждена по каталогу',weight_only:'Указана только масса',unverified:'Не подтверждена'})[p.packagingStatus]||'Уточняется';
const normalize=s=>String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[\s\-–—_.]+/g,'');
const choices=[
 {category:'Компаунды',title:'Заливка и компаунды',desc:'Компаунды · 17 марок',sample:1},
 {category:'Герметики',title:'Герметизация',desc:'Герметики · 15 марок',sample:25},
 {category:'Полы',title:'Составы для полов',desc:'Полы · 5 марок',sample:36},
 {category:'Разделительные смазки',title:'Разделение форм',desc:'Смазки · 3 марки',sample:34}
];
let active=-1, limit=8, selected=new Set(), amounts=new Map(), opened=null, lastFocus=null, lastDraft='';
const matches=(p,q,cat,pk)=> (!q||normalize(p.name+' '+p.slug+' '+p.alt).includes(normalize(q)))&&(!cat||p.category===cat)&&(!pk||(pk==='known'?p.packagingStatus!=='unverified':p.packagingStatus===pk));
function filtered(){return products.filter(p=>matches(p,$('search').value,$('category').value,$('pack').value))}
function productCard(p){
 return '<article class="product"><button class="image-btn" data-open="'+p.id+'" aria-label="Подробнее: '+esc(p.name)+'"><img loading="lazy" decoding="async" src="'+esc(local(displayCover(p)))+'"'+(display.covers[p.id]?'':' srcset="'+esc(local(p.thumbs['400'].webp))+' 400w, '+esc(local(p.thumbs['800'].webp))+' 800w"')+' sizes="(max-width:690px) 48vw, 25vw" alt="'+esc(p.alt)+'"><span class="tag">3D-визуализация</span></button><div class="product-info"><span class="product-category">'+esc(p.category)+'</span><h3>'+esc(p.name)+'</h3><p class="packaging"><b>Фасовка:</b> '+esc(packaging(p))+'</p><div class="product-actions"><button data-open="'+p.id+'">Подробнее</button><button class="add'+(selected.has(p.id)?' chosen':'')+'" data-add="'+p.id+'" aria-pressed="'+selected.has(p.id)+'">'+(selected.has(p.id)?'В подборе ✓':'В подбор +')+'</button></div></div></article>'
}
function renderGrid(){
 const list=filtered();
 $('resultCount').textContent=list.length+' из '+products.length+' материалов';
 $('grid').innerHTML=list.length?list.slice(0,limit).map(productCard).join(''):'<p class="empty" style="grid-column:1/-1">По этим фильтрам материалов нет. Попробуйте другое название или категорию.</p>';
 $('showMore').hidden=list.length<=limit;
 $('showMore').textContent='Показать ещё · '+Math.max(0,list.length-limit);
}
function renderChoices(){}
function pick(index, scroll){active=index; $("category").value=choices[index].category;$("search").value="";$("pack").value="";limit=8;renderGrid();if(scroll)$("catalog").scrollIntoView({behavior:"smooth"});}
function invalidateDraft(){lastDraft='';$('output').hidden=true;}
function renderSelected(){
 $('counter').textContent=selected.size;
 $('briefCount').textContent=selected.size+' позиций';
 $('selected').innerHTML=selected.size?[...selected].map(id=>{const p=byId(id);return '<div class="selected-row"><div><strong>'+esc(p.name)+'</strong><small>'+esc(p.category)+' · '+esc(packaging(p))+'</small></div><label class="ars-amount">Количество / ед.<input data-amount="'+id+'" value="'+esc(amounts.get(id)||'')+'" maxlength="80" placeholder="Например, 2 уп." aria-label="Количество '+esc(p.name)+'"></label><button data-remove="'+id+'" aria-label="Убрать '+esc(p.name)+'">Убрать ×</button></div>'}).join(''):'<div class="empty">Список пока пуст. Добавьте материал из каталога или опишите задачу для предварительного подбора.</div>';
}
function toggle(id){id=Number(id);if(!byId(id))return;if(selected.has(id)){selected.delete(id);amounts.delete(id)}else{selected.add(id)}invalidateDraft();renderSelected();renderGrid();if(opened!==null&&$('details').open){const button=$('detailAdd');if(button){button.textContent=selected.has(id)?'Убрать из подбора':'Добавить в подбор';button.setAttribute('aria-pressed',String(selected.has(id)))}}}
function openDetails(id){
 const p=byId(id);if(!p)return; opened=p.id;lastFocus=document.activeElement;
 const images=[p.thumbs['800'].webp,...p.gallery].map(local);
 $('detailBody').innerHTML='<div class="detail-grid"><div><img class="detail-main" id="detailImage" src="'+esc(images[0])+'" alt="'+esc(p.alt)+'"><div class="gallery">'+images.map((x,i)=>'<button data-img="'+i+'" aria-pressed="'+(i===0)+'" aria-label="Изображение '+(i+1)+'"><img src="'+esc(x)+'" alt=""></button>').join('')+'</div><p class="note">Условная 3D-визуализация упаковки. Не фото производителя.</p></div><div><div class="eyebrow">'+esc(p.category)+' / №'+p.id+'</div><h2>'+esc(p.name)+'</h2><p>'+esc(p.alt.split(' — ').slice(1).join(' — ').replace(/, визуализация упаковки.*/i,''))+'</p><dl><dt>Фасовка</dt><dd>'+esc(packaging(p))+'</dd><dt>Статус данных</dt><dd>'+esc(status(p))+'</dd><dt>Цвет</dt><dd>'+esc(p.colors||'Уточняется')+'</dd></dl><p class="note">Характеристики и применимость — по актуальному паспорту. Изображение не заменяет техдокументацию.</p><button id="detailAdd" class="button wide" data-add="'+p.id+'" aria-pressed="'+selected.has(p.id)+'">'+(selected.has(p.id)?'Убрать из подбора':'Добавить в подбор')+'</button><a class="button outline wide" href="'+esc(local(p.card))+'" download="'+esc(p.slug)+'-card.jpg">Скачать инфокарточку ↓</a><button type="button" class="button outline wide" data-engineer-product="'+p.id+'">Спросить инженера</button></div></div>';
 $('details').showModal();$('close').focus();
}
function makeDraft(){
 let task=$('task').value.trim(),qty=$('quantity').value.trim(),deadline=$('deadline').value.trim();
 if(!task&&!selected.size){$('task').focus();$('task').setCustomValidity('Добавьте материал или опишите задачу');$('task').reportValidity();return;}
 $('task').setCustomValidity('');
 const lines=['АРСЕНАЛ · ЧЕРНОВИК ЗАПРОСА НА ПОДБОР','Демонстрационный прототип. Не заказ и не коммерческое предложение.','','Задача: '+(task||'Требуется уточнить'),'Планируемый объём: '+(qty||'Требуется уточнить'),'Требуемый срок: '+(deadline||'Требуется уточнить'),'','Материалы:'];
 if(selected.size)[...selected].forEach((id,i)=>{const p=byId(id);lines.push((i+1)+'. '+p.name+' ('+p.category+')','   Фасовка: '+packaging(p)+'; '+status(p),'   Количество: '+(amounts.get(id)||'Требуется уточнить'));});
 else lines.push('Нужен предварительный подбор по условиям задачи.');
 lines.push('','Требуется подтвердить: применимость, технический паспорт, актуальную фасовку, наличие, стоимость и срок поставки.','Данные не отправлены.');
 lastDraft=lines.join('\n'); $('result').textContent=lastDraft; $('output').hidden=false;
}
function downloadDraft(){if(!lastDraft)return;const url=URL.createObjectURL(new Blob(['\ufeff'+lastDraft],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='arsenal-brief-demo.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
choices.forEach(c=>{const opt=document.createElement('option');opt.value=c.category;opt.textContent=c.category;$('category').append(opt)});
['search','category','pack'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',()=>{active=choices.findIndex(c=>c.category===$('category').value);limit=8;renderChoices();renderGrid()}));
$('reset').addEventListener('click',()=>{active=-1;limit=8;$('search').value='';$('category').value='';$('pack').value='';renderChoices();renderGrid()});
$('showMore').addEventListener('click',()=>{limit+=8;renderGrid()});
$('grid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.open)openDetails(b.dataset.open);else if(b.dataset.add)toggle(b.dataset.add)});
$('selected').addEventListener('click',e=>{const b=e.target.closest('[data-remove]');if(b)toggle(b.dataset.remove)});
$('selected').addEventListener('input',e=>{const f=e.target.closest('[data-amount]');if(!f)return;const id=Number(f.dataset.amount);if(!selected.has(id))return;amounts.set(id,f.value.trim().slice(0,80));invalidateDraft()});
$('details').addEventListener('click',e=>{if(e.target===$('details')){$('details').close();return}const b=e.target.closest('button');if(!b)return;if(b.dataset.add)toggle(b.dataset.add);if(b.dataset.engineerProduct!==undefined){const id=Number(b.dataset.engineerProduct);$('details').close();window.arsenalEngineerOpen?.(id);return;}if(b.dataset.img!==undefined){const p=byId(opened);if(!p)return;const images=[p.thumbs['800'].webp,...p.gallery].map(local);$('detailImage').src=images[Number(b.dataset.img)];$('details').querySelectorAll('[data-img]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}});
$('close').addEventListener('click',()=>$('details').close());
$('details').addEventListener('close',()=>{opened=null;if(lastFocus?.isConnected)lastFocus.focus();else $('catalog').focus()});
['task','quantity','deadline'].forEach(id=>$(id).addEventListener('input',()=>{invalidateDraft();$('task').setCustomValidity('')}));
$('generate').addEventListener('click',makeDraft);$('download').addEventListener('click',downloadDraft);
$('categoryCards').innerHTML=choices.map((c,i)=>'<a class="fin-task dy-card dy-card--demo dy-card--interactive" href="#catalog" data-category-choice="'+i+'"><h3 class="dy-card__title">'+esc(c.title)+'</h3><span class="fin-task-go">'+esc(c.desc)+' — открыть <svg class="dy-icon dy-icon--sm" aria-hidden="true"><use href="#i-arrow"/></svg></span></a>').join('');
$('categoryCards').addEventListener('click',e=>{const a=e.target.closest('[data-category-choice]');if(a){e.preventDefault();pick(Number(a.dataset.categoryChoice),true)}});
window.arsenalAction=(href)=>{const m=String(href).match(/^#(add|product)-(\d+)$/);if(!m)return;if(m[1]==='add'){const id=Number(m[2]);if(!selected.has(id))toggle(id);$('brief').scrollIntoView({behavior:'smooth'});}else openDetails(m[2]);};
document.addEventListener('click',e=>{const a=e.target.closest('.fin-slide.is-active a');if(a&&/^#(add|product)-/.test(a.getAttribute('href')||'')){e.preventDefault();window.arsenalAction(a.getAttribute('href'));}});
window.arsenalAddProduct=id=>{id=Number(id);if(!selected.has(id)&&byId(id))toggle(id)};
window.arsenalFilterCategory=name=>{const i=choices.findIndex(c=>c.category===name);if(i>=0)pick(i,true)};
window.arsenalEngineerBrief=task=>{if(task&&!$('task').value.trim()){$('task').value=task;invalidateDraft()}$('brief').scrollIntoView({behavior:'smooth'})};
renderGrid();renderSelected();