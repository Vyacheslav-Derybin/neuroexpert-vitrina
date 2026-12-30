import {auditClock} from './audit-clock.mjs';

const TG_HOSTS=new Set(['t.me','telegram.me','telegram.dog']);
const TG_PRIVATE=new Set(['c','joinchat','addstickers','addlist','proxy','socks','share','iv','login']);
const TG_USERNAME=/^[A-Za-z0-9_]{4,32}$/;
const PAGE_DOMAINS=['youtube.com','youtu.be','youtube-nocookie.com','vk.com','vk.ru','rutube.ru','dzen.ru','zen.yandex.ru','ok.ru','avito.ru','ozon.ru','wildberries.ru','wb.ru','market.yandex.ru','instagram.com','facebook.com','tiktok.com','x.com','twitter.com','twitch.tv','pinterest.com'];
const KIND_LABEL={site:'Сайт / лендинг',page:'Публичная страница',tg_channel:'Telegram-канал',tg_bot:'Telegram-бот'};
const FORMAT_HINT='Сайт или публичный Telegram-канал. Приватные приглашения, IP-адреса и ссылки с логином не проверяются.';
const SCAN_CHECKS={
  site:['Доступность страницы','DNS и домен','TLS/SSL и сертификат','Редиректы и HTTPS','Заголовки безопасности','SEO-база','Доступность (a11y)','Ссылки на странице','Открытые порты','Почтовая защита','Стек технологий','Защита периметра'],
  page:['Доступность страницы','Заголовки и meta','Тексты и ссылки','Изображения и alt','Ответ сервера','Оценка'],
  tg_channel:['Страница канала','Название и описание','Подписчики и охват','Посты и регулярность','Ссылки в канале','Оценка'],
  tg_bot:['Страница бота','Название и описание','Запуск и сценарий','Ссылки и Mini App','Оценка'],
};

function hostLooksValid(host){
  if(!host||host.length>253)return false;
  const labels=host.split('.');
  if(labels.length<2)return false;
  for(const s of labels){
    if(!s||s.length>63||!/^[a-z0-9-]+$/i.test(s)||s.startsWith('-')||s.endsWith('-'))return false;
  }
  return !/^\d+$/.test(labels[labels.length-1]);
}
function isPageHost(host){
  return PAGE_DOMAINS.some(d=>host===d||host.endsWith('.'+d));
}
function fail(reason){return {ok:false,reason}}

// Правила совпадают с серверным parse_target: сайт, публичный канал/бот Telegram, публичная страница.
export function validateAddress(raw){
  const v=String(raw??'').trim();
  if(!v)return fail('Вставьте ссылку на сайт или публичный канал. Например, example.ru или t.me/channel.');
  if(v.length>2048)return fail('Ссылка слишком длинная — максимум 2048 символов.');
  if(/\s/u.test(v))return fail('В ссылке не должно быть пробелов.');
  if(v.startsWith('@')){
    const username=v.slice(1);
    if(!TG_USERNAME.test(username))return fail('Проверьте username Telegram: нужен формат @name.');
    const kind=username.toLowerCase().endsWith('bot')?'tg_bot':'tg_channel';
    return {ok:true,url:'https://t.me/'+username,kind,label:KIND_LABEL[kind]};
  }
  const hasScheme=/^https?:\/\//i.test(v);
  if(!hasScheme){
    const other=/^[a-z][a-z\d+.\-]*:(?!\d)/i.exec(v);
    if(other)return fail('Поддерживаются только ссылки http:// и https://.');
  }
  let url;
  try{url=new URL(hasScheme?v:'https://'+v)}
  catch{return fail('Не получается разобрать ссылку. Пример: example.ru или t.me/channel.')}
  if(url.protocol!=='http:'&&url.protocol!=='https:')return fail('Поддерживаются только ссылки http:// и https://.');
  if(url.username||url.password)return fail('Ссылки с логином и паролем не принимаются.');
  if(url.port&&url.port!=='80'&&url.port!=='443')return fail('Допустимы только стандартные порты 80 и 443.');
  const host=url.hostname.replace(/\.$/,'').toLowerCase();
  if(!host)return fail('В ссылке не указан домен.');
  if(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)||host.includes(':')||host.startsWith('['))
    return fail('IP-адреса не принимаются — укажите домен.');
  if(TG_HOSTS.has(host)){
    const segs=url.pathname.split('/').filter(Boolean);
    if(!segs.length)return fail('Укажите канал или бота: например, t.me/name.');
    const first=segs[0], second=segs[1]||'', low=first.toLowerCase();
    if(first.startsWith('+')||TG_PRIVATE.has(low)||second.startsWith('+'))
      return fail('Приватные и служебные ссылки Telegram не поддерживаются — нужна публичная ссылка на канал или бота.');
    if(low==='s'){
      if(!second||!TG_USERNAME.test(second))return fail('Проверьте ссылку на публичный канал Telegram.');
      if(second.toLowerCase().endsWith('bot'))return fail('Это ссылка на бота — укажите t.me/<имя_бота>.');
      return {ok:true,url:'https://t.me/s/'+second,kind:'tg_channel',label:KIND_LABEL.tg_channel};
    }
    if(!TG_USERNAME.test(first))return fail('Проверьте имя канала или бота в ссылке Telegram.');
    if(low.endsWith('bot')){
      if(second&&!/^[A-Za-z0-9_-]{1,64}$/.test(second))return fail('Проверьте ссылку на Mini App бота.');
      return {ok:true,url:'https://t.me/'+first+(second?'/'+second:''),kind:'tg_bot',label:KIND_LABEL.tg_bot};
    }
    return {ok:true,url:'https://t.me/'+first,kind:'tg_channel',label:KIND_LABEL.tg_channel};
  }
  if(!hostLooksValid(host))return fail('Проверьте домен в ссылке — похоже, в нём опечатка.');
  const kind=isPageHost(host)?'page':'site';
  const path=url.pathname||'/';
  return {ok:true,url:url.protocol+'//'+host+path+url.search,kind,label:KIND_LABEL[kind]};
}

export function address(raw){
  const result=validateAddress(raw);
  return result.ok?result.url:null;
}

// The application supplies start/status/renderReport. No sample endpoint, generated scores or mock success.
export function mountAudit(root,api,video=null){
  if(!root||!api||!['start','status','renderReport'].every(k=>typeof api[k]==='function'))
    throw new TypeError('Нужен адаптер сервиса аудита');
  const q=s=>root.querySelector(s);
  const form=q('form'), field=q('input'), start=q('[type=submit]');
  const retry=q('[data-retry]'), openLast=q('[data-open-last]'), fallback=q('[data-backup]');
  const error=q('#audit-error'), hint=q('#audit-hint'), formatHint=q('#audit-format');
  const stateBox=q('[data-state]'), stateTitle=q('[data-state-title]');
  const stage=q('[data-phase]'), clockNode=q('[data-clock]'), result=q('[data-result]');
  const events=new AbortController(), options={signal:events.signal};
  let timer,poll,pending=false,running=false,job=null,clock=null,requestKey=null,disposed=false,touched=false;
  let scanTimer=null,scanItems=[],scanStep=0;
  const reduced=()=>!!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const scanBox=(()=>{
    const box=document.createElement('div');
    box.className='dy-audit-scan';box.hidden=true;box.setAttribute('aria-hidden','true');
    box.innerHTML='<div class="dy-audit-scan-head"><span class="dy-audit-scan-pulse"></span><span data-scan-label>Идёт проверка…</span></div><div class="dy-audit-scan-bar"><i></i></div><ul class="dy-audit-scan-list"></ul>';
    (q('.dy-audit-state-body')||stateBox||root).appendChild(box);
    return box;
  })();
  const scanLabel=scanBox.querySelector('[data-scan-label]'),scanList=scanBox.querySelector('.dy-audit-scan-list');
  function paintScan(idx){
    scanItems.forEach((li,i)=>{li.dataset.s=i<idx?'done':i===idx?'now':'wait'});
    show(scanLabel,idx<0?'Идёт проверка…':idx<scanItems.length?scanItems[idx].textContent+'…':'Свожу результаты…');
  }
  function runScanTick(){
    if(scanTimer||disposed)return;
    if(reduced()){paintScan(-1);show(scanLabel,'Идёт проверка: '+scanItems.length+' проверок…');return}
    const stepMs=Math.max(240,Math.min(480,Math.round(4200/Math.max(1,scanItems.length))));
    scanTimer=setInterval(()=>{
      if(scanStep<scanItems.length){paintScan(scanStep);scanStep+=1}
      else{clearInterval(scanTimer);scanTimer=null;paintScan(scanItems.length)}
    },stepMs);
  }
  function startScan(kind){
    const items=SCAN_CHECKS[kind]||SCAN_CHECKS.site;
    scanItems=items.map(t=>{const li=document.createElement('li');li.className='dy-audit-scan-item';const mark=document.createElement('span');mark.className='dy-audit-scan-mark';li.append(mark,document.createTextNode(t));return li});
    scanList.replaceChildren(...scanItems);scanStep=0;
    scanBox.hidden=false;paintScan(0);runScanTick();
  }
  function stopScan(){clearInterval(scanTimer);scanTimer=null;scanBox.hidden=true}

  function show(node,text){if(node&&node.textContent!==text)node.textContent=text}
  function setStatus(status,title,phase='',clockText=''){
    if(stateBox){
      stateBox.hidden=!status;
      stateBox.dataset.status=status||'idle';
    }
    show(stateTitle,title);
    show(stage,phase);
    show(clockNode,clockText);
  }
  function paintQuota(){
    show(hint,api.limitText||'');
    const canOpen=typeof api.lastResult==='function'&&!!api.lastResult();
    if(openLast)openLast.hidden=!(api.exhausted&&canOpen);
  }
  function paintFormat(){
    if(!formatHint)return;
    const value=field.value.trim();
    if(!value){show(formatHint,FORMAT_HINT);return}
    const check=validateAddress(value);
    if(check.ok)show(formatHint,'Формат: '+check.label);
    else show(formatHint,FORMAT_HINT);
  }
  function validate({loud=false}={}){
    const check=validateAddress(field.value);
    const hasText=!!field.value.trim();
    const report=loud||(touched&&hasText);
    field.setAttribute('aria-invalid',String(report&&!check.ok));
    show(error,report&&!check.ok?check.reason:'');
    start.disabled=running||!check.ok||!!api.exhausted;
    return check;
  }
  function stopClock(){
    clearInterval(timer);timer=null;
    clearTimeout(poll);poll=null;
    clearInterval(scanTimer);scanTimer=null;
  }
  function tick(){
    if(running&&clock)show(clockNode,clock.view().text);
    else show(clockNode,'');
  }
  function pause(){video?.pause()}

  function receive(event){
    if(!clock||!event)return;
    let accepted=false;
    try{accepted=clock.accept(event)}catch{return}
    if(!accepted)return;
    const view=clock.view();
    if(view.state==='queued'||view.state==='running'){
      if(event.id)job=event.id;
      setStatus('waiting','Ожидание',event.stage||(view.state==='queued'?'Проверка в очереди':'Идёт проверка'),view.text);
      if(!timer)timer=setInterval(tick,250);
      if(!document.hidden&&job&&!poll)poll=setTimeout(()=>sync(),2400);
      return;
    }
    finish(event,view);
  }

  function finish(event,view){
    stopClock();
    stopScan();
    running=false;job=null;
    field.readOnly=false;
    form.setAttribute('aria-busy','false');
    show(start,'Старт');
    paintQuota();
    paintFormat();
    if(view.state==='done'&&event.report){
      try{
        api.renderReport(result,event.report,{
          receivedAt:event.receivedAt||event.serverMs,
          onAgain:()=>{
            setStatus('','','');
            show(error,'');
            retry.hidden=true;fallback.hidden=true;
            paintQuota();
          }
        });
        setStatus('done','Готово','Проверка завершена');
        retry.hidden=true;fallback.hidden=true;
      }catch{
        setStatus('error','Ошибка','Отчёт получен, но открыть его не удалось.');
        fallback.hidden=false;retry.hidden=false;retry.textContent='Повторить';
      }
      validate();
      return;
    }
    if(view.state==='limited'){
      setStatus('error','Ошибка',event.message||view.text);
      retry.hidden=true;
      fallback.hidden=true;
      paintQuota();
      validate();
      return;
    }
    if(view.state==='invalid'){
      setStatus('','','');
      validate();
      field.setAttribute('aria-invalid','true');
      show(error,event.message||'Проверьте ссылку: она должна быть публичной и корректной.');
      field.focus();
      return;
    }
    setStatus('error','Ошибка',event.message||view.text);
    retry.hidden=false;retry.textContent='Повторить';
    fallback.hidden=false;
    validate();
  }

  async function sync(url){
    if(pending||disposed)return;
    pending=true;retry.hidden=true;clearTimeout(poll);poll=null;
    try{
      const data=job?await api.status(job,options):await api.start(url,{...options,requestKey});
      if(!disposed)receive(data);
    }catch{
      if(!disposed){
        stopClock();
        stopScan();
        running=false;field.readOnly=false;
        form.setAttribute('aria-busy','false');show(start,'Старт');
        setStatus('error','Ошибка','Не удалось получить состояние. Проверьте соединение и повторите запрос.');
        retry.hidden=false;retry.textContent='Повторить';fallback.hidden=false;
        validate();
      }
    }finally{pending=false}
  }

  function launch(url,key,kind){
    running=true;job=null;requestKey=key||crypto.randomUUID();
    clock=auditClock();clock.begin();
    field.readOnly=true;start.disabled=true;
    form.setAttribute('aria-busy','true');show(start,'Проверяю…');
    retry.hidden=true;openLast.hidden=true;fallback.hidden=true;
    result.replaceChildren();show(error,'');
    setStatus('waiting','Ожидание','Запускаю проверку…',clock.view().text);
    stopClock();timer=setInterval(tick,250);
    startScan(kind||'site');
    sync(url);
  }

  field.addEventListener('focus',pause,options);
  field.addEventListener('input',()=>{pause();api.remember?.(field.value);paintFormat();validate()},options);
  field.addEventListener('blur',()=>{touched=!!field.value.trim();validate()},options);
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(running||disposed)return;
    const check=validate({loud:true});
    if(!check.ok||api.exhausted){if(!check.ok)field.focus();return}
    pause();
    launch(check.url,undefined,check.kind);
  },options);
  retry.addEventListener('click',()=>{
    if(running||disposed)return;
    if(job){sync();return}
    const check=validate({loud:true});
    if(!check.ok){field.focus();return}
    pause();
    launch(check.url,requestKey,check.kind);
  },options);
  if(openLast)openLast.addEventListener('click',()=>{
    if(typeof api.lastResult!=='function')return;
    const saved=api.lastResult();
    if(!saved||!saved.report)return;
    try{
      api.renderReport(result,saved.report,{receivedAt:saved.serverMs,onAgain:()=>{
        setStatus('','','');show(error,'');retry.hidden=true;fallback.hidden=true;paintQuota();
      }});
      setStatus('done','Готово','Открыт последний результат');
      openLast.hidden=true;retry.hidden=true;fallback.hidden=true;
    }catch{
      setStatus('error','Ошибка','Не удалось открыть сохранённый отчёт.');
    }
  },options);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stopClock();pause()}
    else if(running){
      if(!timer)timer=setInterval(tick,250);
      if(!scanBox.hidden)runScanTick();
      tick();
      if(job&&!poll)poll=setTimeout(()=>sync(),0);
    }
  },options);
  if(video){video.defaultPlaybackRate=.85;video.playbackRate=.85;video.preservesPitch=true}
  if(typeof api.savedUrl==='string'&&api.savedUrl&&!field.value)field.value=api.savedUrl;
  show(hint,api.limitText||'');
  show(formatHint,FORMAT_HINT);
  form.hidden=false;fallback.hidden=true;
  validate();paintQuota();paintFormat();
  if(typeof api.restore==='function'){
    try{
      const saved=api.restore();
      if(saved&&saved.report){
        clock=auditClock();
        if(clock.accept(saved)){
          try{
            api.renderReport(result,saved.report,{
              receivedAt:saved.receivedAt||saved.serverMs,
              onAgain:()=>{setStatus('','','');show(error,'');retry.hidden=true;fallback.hidden=true;paintQuota()}
            });
            setStatus('done','Готово','Последний результат');
            paintQuota();validate();
          }catch{
            setStatus('error','Ошибка','Отчёт получен, но открыть его не удалось.');
            fallback.hidden=false;
          }
        }
      }
    }catch{}
  }
  return ()=>{disposed=true;events.abort();stopClock();running=false;form.hidden=true;fallback.hidden=false};
}
