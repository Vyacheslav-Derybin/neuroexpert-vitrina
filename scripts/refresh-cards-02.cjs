/* Только локальная QA. Запуск из окружения оператора с Playwright.
   node scripts/refresh-cards-02.cjs [--check] [--all]
   Не правит сборку /demo/ks/ и не делает публикацию. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'), base='http://127.0.0.1:8901';
const read=f=>fs.readFileSync(path.resolve(root,f),'utf8');
const save=(f,txt)=>fs.writeFileSync(path.resolve(root,f),txt);
const out='assets/shots-02', check=process.argv.includes('--check'), all=process.argv.includes('--all');
const files=['index.html','portfolio/index.html','tools/index.html'];
const groups=['.fin-slide > .fin-card','.pf-case','#prod article, #tools article'];
const keys=[['arsenal','blog','ks','nyrecord','parser','arbarea','audit','ai'],['arsenal','arbarea','sverka','audit','parser','smeta'],['arsenal','arbarea','audit','parser','smeta','voice','ks']];
const sources={arsenal:'https://arsenalcom.ru/',blog:'/blog/',ks:'/demo/ks/cabinet/',nyrecord:'/demo/ny-record/',parser:'/tools/parser/',arbarea:'https://arbarea-mobile-app.vercel.app/',audit:'/blog/audit-saita/',ai:'/ai/',sverka:'/demo/sverka/',smeta:'/tools/smeta/',voice:'/tools/#voice'};
const labels={arsenal:'Арсенал',blog:'Статьи',ks:'Кабинет КС-2 и КС-3',nyrecord:'Демо онлайн-записи',parser:'Таблица прайса',arbarea:'Каталог Arbarea',audit:'Разбор аудита сайта',ai:'Внедрение ИИ',sverka:'Сверка сметы',smeta:'Смета',voice:'Голосовой ассистент'};
const report=['# Проверка карточек '+new Date().toISOString(),'','| Карточка | Файл | Источник | Дата UTC | Куда ведёт | Статус |','|---|---|---|---|---|---|'];
const status=new Map(),shots={},bad=[];
const address=value=>new URL(value,base).href;
const local=new Set(['127.0.0.1','arsenalcom.ru','www.arsenalcom.ru','arbarea-mobile-app.vercel.app']);
async function visit(ctx,href,capture){
 const p=await ctx.newPage(),errors=[];
 try{
  if(!local.has(new URL(href).hostname))throw Error('Unknown destination');
  const ks=href.startsWith(base+'/demo/ks/');
  if(ks){p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&['document','script','stylesheet','font'].includes(r.request().resourceType()))errors.push(r.status()+' '+r.url())});}
  const r=await p.goto(href,{waitUntil:'domcontentloaded',timeout:18000});
  if(r.status()!==200)throw Error('HTTP '+r.status());
  if(new URL(href).origin===base&&new URL(p.url()).origin!==base)throw Error('Уход с локального сервера');
  await p.waitForTimeout(950);
  const hash=new URL(href).hash;
  if(hash){await p.locator(hash).first().waitFor({state:'visible',timeout:3500});await p.locator(hash).first().evaluate(el=>el.scrollIntoView({block:'start'}));}
  if(ks){
    const paths=await p.locator('script[src],iframe[src],link[rel=stylesheet]').evaluateAll(es=>es.map(el=>el.src||el.href));
    const outside=paths.filter(s=>!s.startsWith(locationURL('/demo/ks/')));
    if(outside.length)throw Error('Пути вне /demo/ks/: '+outside[0]+'. Пересобрать с basePath');
    if(!capture){const frame=p.frameLocator('iframe').first();if(await p.locator('iframe').count())await frame.locator('body').filter({hasText:/КС|смет/i}).waitFor({timeout:4500});}
  }
  if(capture){
    if(capture==='arbarea')await p.getByText('Открыть каталог',{exact:true}).first().click({timeout:5000});
    if(capture==='smeta')await p.getByText('Показать таблицу',{exact:true}).first().click({timeout:5000});
    if(['ai','blog','parser','smeta'].includes(capture))await p.locator('main h2').first().evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().y-110));
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1500);
    let text=await p.locator('body').innerText();
    if(text.trim().length<55||/Application error|404:|This page could not be found/i.test(text))throw Error('Пустая страница или ошибка');
    if(ks&&!/объект|период|смет|акт/i.test(text))throw Error('Кабинет не загрузился');
    if(errors.length)throw Error(errors.join('; '));
    const png=await p.screenshot({animations:'disabled'});
    const bytes=await p.evaluate(async s=>{const img=new Image();img.src='data:image/png;base64,'+s;await img.decode();if(img.width!==1280||img.height!==800)throw Error('Неверный размер');const c=document.createElement('canvas');c.width=1280;c.height=800;c.getContext('2d').drawImage(img,0,0);return c.toDataURL('image/webp',.9).split(',')[1]},png.toString('base64'));
    const file=`${out}/${capture}.webp`;save(file,Buffer.from(bytes,'base64'));shots[capture]={file,source:href,date:new Date().toISOString().slice(0,10)};
  }
  if(errors.length)throw Error(errors.join('; '));
  return '200 OK';
 }finally{await p.close()}
}
function locationURL(p){return base+p}
(async()=>{
 fs.mkdirSync(path.join(root,out),{recursive:true});
 const browser=await chromium.launch();
 try{
 const ctx=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'reduce',locale:'ru-RU',serviceWorkers:'block'});
 const pages=[];
 for(const [i,file] of files.entries()){
  const p=await ctx.newPage(),url=address('/'+file.replace('index.html',''));
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:15000});await p.waitForTimeout(700);
  if(await p.locator('h1 em,h1 i').count())bad.push(file+' h1');
  if(i===0&&await p.locator('.fin-slide.is-active').count()!==1)bad.push('Кольцо не инициализировано');
  const cards=await p.locator(groups[i]).evaluateAll(es=>es.map(e=>({label:e.querySelector('h3').innerText,href:(e.matches('a')?e:e.querySelector('.pf-open,.in-card-foot a.fin-go')).href,img:e.querySelector('img').getAttribute('src')})));
  if(cards.length!==keys[i].length)throw Error(file+' Количество карточек изменилось. Сверить keys.');
  for(let j=0;j<cards.length;j++){
    const card=cards[j],k=keys[i][j];
    if(!card.img.includes(k==='voice'?'voice':k)||!card.href)throw Error('Сверить порядок: '+file+' '+k);
    if(k==='ks'&&card.href!==address('/demo/ks/'))throw Error('Неверный href КС');
    if(!status.has(card.href)){console.log('GET',card.href);try{status.set(card.href,await visit(ctx,card.href))}catch(e){status.set(card.href,'FAIL '+e.message.slice(0,180));bad.push(card.href)}}
  }
  if(i===1)for(const [kind,total] of [['tool',4],['prod',2],['all',6]]){await p.locator(`button[data-kind=${kind}]`).click({timeout:4000});await p.waitForTimeout(400);if(await p.locator('.pf-case:visible').count()!==total)bad.push('Фильтр '+kind)}
  for(const width of [320,390,768,1280]){await p.setViewportSize({width,height:844});await p.waitForTimeout(180);if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))bad.push(file+' overflow '+width)}
  pages.push({file,cards});await p.close();
 }
 for(const [k,s] of Object.entries(sources)){
  const file=`${out}/${k}.webp`,src=path.join(root,file);
  const cached=fs.existsSync(src);
  if(!check&&(all||!cached||k==='ks'||k==='arsenal')){
    try{console.log('Снимок',k);await visit(ctx,address(s),k)}catch(e){console.warn(k,e.message);if(!cached||k==='ks')bad.push('Снимок '+k+': '+e.message.slice(0,160))}
  }
  if(!shots[k]&&cached){const meta=path.join(root,out,'sources.json');const old=fs.existsSync(meta)?JSON.parse(read(out+'/sources.json'))[k]:null;shots[k]=old||{file,source:k==='arsenal'?'/portfolio/#arsenal (облако)':s,date:'2026-12-13'}}
  if(!shots[k])bad.push('Нет '+k);
 }
 const probe=await ctx.newPage();
 for(const [key,shot] of Object.entries(shots)){
  const src=address('/'+shot.file);await probe.goto(src,{waitUntil:'load'});
  if(!await probe.evaluate(()=>document.images[0]?.naturalWidth===1280&&document.images[0]?.naturalHeight===800)){bad.push('Проверить размер '+key);delete shots[key]}
 }
 save(out+'/sources.json',JSON.stringify(shots,null,2));
 for(const [i,{file,cards}] of pages.entries()){
  let html=read(file);
  for(const [j,card] of cards.entries()){
    const k=keys[i][j],shot=shots[k];
    report.push(`|${file}: ${card.label}|${shot?.file||'НЕТ'}|${shot?.source||sources[k]}|${shot?.date||'нет'}|${card.href}|${status.get(card.href)}|`);
    if(!shot)continue;
    const pos=html.indexOf(`src="${card.img}"`,html.indexOf(i===0?'data-carousel':i===1?'id="works"':'id="prod"'));
    if(pos<0)throw Error('Изменён HTML '+file+' '+k);
    const start=html.lastIndexOf('<img',pos),end=html.indexOf('>',pos)+1;
    if(start<0||end<=pos||pos-start>180)throw Error('Сверить img '+card.img);
    const tag=`<img src="/${shot.file}" alt="${labels[k]}" width="1280" height="800" loading="${i===0&&j===3?'eager':'lazy'}" decoding="async">`;
    if(check){if(card.img!=='/'+shot.file)bad.push('Старое превью '+card.label)}else html=html.slice(0,start)+tag+html.slice(end);
  }
  if(!check&&html!==read(file)){save(file+'.tmp',html);fs.renameSync(path.join(root,file+'.tmp'),path.join(root,file))}
 }
 }finally{await browser.close()}
})().catch(e=>bad.push(e.message)).finally(()=>{report.push('',...bad.map(x=>'- FAIL: '+x));save('docs/ASTRA-LOCAL-02.md',report.join('\n'));console.log(bad.length?bad:'OK');if(bad.length)process.exitCode=1});
