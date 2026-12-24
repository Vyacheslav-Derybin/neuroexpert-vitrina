import {auditClock} from './audit-clock.mjs';

const TG_HOSTS=new Set(['t.me','telegram.me','telegram.dog']);
const TG_PRIVATE=new Set(['c','joinchat','addstickers','addlist','proxy','socks','share','iv','login']);

export function address(raw){
  const v=String(raw??'').trim();
  if(!v || /[\s\\]/u.test(v))return null;
  if(/^@[A-Za-z0-9_]{4,32}$/.test(v))return 'https://t.me/'+v.slice(1);
  if(/^[a-z][a-z\d+.\-]*:/i.test(v)&&!/^https?:\/\//i.test(v))return null;
  try{
    const url=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);
    if(url.username || url.password)return null;
    if(url.port && url.port!=='80' && url.port!=='443')return null;
    const host=url.hostname.replace(/\.$/,'').toLowerCase();
    if(!host.includes('.'))return null;
    const labels=host.split('.');
    if(labels.some(s=>!s||s.length>63||!/^[a-z0-9-]+$/i.test(s)||s.startsWith('-')||s.endsWith('-')))return null;
    if(/^\d+$/.test(labels[labels.length-1]))return null;
    if(TG_HOSTS.has(host)){
      const segs=url.pathname.split('/').filter(Boolean);
      if(!segs.length)return null;
      const first=segs[0], low=first.toLowerCase();
      if(first.startsWith('+') || TG_PRIVATE.has(low) || (segs[1]||'').startsWith('+'))return null;
      if(low==='s'){
        if(!segs[1] || !/^[A-Za-z0-9_]{4,32}$/.test(segs[1]))return null;
      }else if(!/^[A-Za-z0-9_]{4,32}$/.test(first))return null;
      else if(low.endsWith('bot') && segs[1] && !/^[A-Za-z0-9_-]{1,64}$/.test(segs[1]))return null;
    }
    return url.href;
  }catch{return null}
}

// The application supplies start/status/renderReport. No sample endpoint, generated scores or mock success.
export function mountAudit(root,api,video=null){
  if(!root || !api || !['start','status','renderReport'].every(k=>typeof api[k]==='function'))
    throw new TypeError('Нужен адаптер сервиса аудита');
  const q=s=>root.querySelector(s), form=q('form'), field=q('input'), start=q('[type=submit]');
  const retry=q('[data-retry]'), fallback=q('[data-backup]'), error=q('#audit-error'), hint=q('#audit-hint');
  const stage=q('[data-phase]'), seconds=q('[data-clock]'), result=q('[data-result]');
  const events=new AbortController(), options={signal:events.signal};
  let timer,poll,job,clock,pending=false,running=false,requestKey=null,disposed=false;
  function show(node,text){if(node)if(node.textContent!==text)node.textContent=text}
  function validate(loud=false){
    const value=address(field.value);
    const invalid=!value && (loud||!!field.value.trim());
    field.setAttribute('aria-invalid',String(invalid));
    show(error,invalid?'Укажите адрес сайта или открытого канала. Например, example.ru или t.me/channel.':'');
    start.disabled=running||!value;
    return value;
  }
  function stop(){
    clearTimeout(poll);clearInterval(timer);running=false;job=null;requestKey=null;
    field.readOnly=false;retry.hidden=true;form.setAttribute('aria-busy','false');
    show(seconds,'');show(start,'Старт');validate();
  }
  function tick(){if(running&&job)show(seconds,clock.view().text)}
  function receive(event){
    if(!clock.accept(event))throw Error('Не удалось подтвердить состояние');
    job=event.id;
    const state=clock.view();
    show(hint,api.limitText||'');
    if(['queued','running'].includes(state.state)){
      show(stage,event.stage|| (state.state==='queued'?'Проверка в очереди':'Проверяю ссылку'));
      tick();clearInterval(timer);timer=setInterval(tick,250);
      if(!document.hidden)poll=setTimeout(sync,2400);
      return;
    }
    const report=event.report;
    stop();
    show(hint,api.limitText||'');
    if(state.state==='done'&&report){
      try{api.renderReport(result,report);show(stage,state.text)}
      catch{show(stage,'Отчёт получен, но открыть его не удалось.');fallback.hidden=false}
    }else{
      show(stage,'');show(error,state.state==='done'?'Сервис не вернул отчёт.':event.message||state.text);
      fallback.hidden=false;
    }
  }
  async function sync(){
    if(pending||!running||disposed)return;
    pending=true;retry.hidden=true;clearTimeout(poll);
    try{
      const data=await(job?api.status(job,options):api.start(address(field.value),{...options,requestKey}));
      if(!disposed)receive(data);
    }catch{
      if(!disposed){
        clearInterval(timer);show(seconds,'');show(stage,'Не удалось получить состояние. Проверьте соединение и повторите запрос.');
        retry.hidden=false;fallback.hidden=false;
      }
    }finally{pending=false}
  }
  function pause(){video?.pause()}
  field.addEventListener('focus',pause,options);
  field.addEventListener('input',()=>{pause();api.remember?.(field.value);validate()},options);
  field.addEventListener('blur',()=>validate(!!field.value),options);
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(running||disposed)return;
    if(!validate(true)){field.focus();return}
    pause();requestKey=crypto.randomUUID();running=true;clock=auditClock();
    field.readOnly=true;start.disabled=true;fallback.hidden=true;
    form.setAttribute('aria-busy','true');show(start,'Проверяю…');
    result.replaceChildren();show(stage,clock.view().text);sync();
  },options);
  retry.addEventListener('click',sync,options);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){clearTimeout(poll);pause()}
    else if(running&&job)sync();
  },options);
  if(video){video.defaultPlaybackRate=.85;video.playbackRate=.85;video.preservesPitch=true}
  if(typeof api.savedUrl==='string' && api.savedUrl && !field.value) field.value=api.savedUrl;
  show(hint,api.limitText||'');
  form.hidden=false;fallback.hidden=true;validate();
  if(typeof api.restore==='function'){
    try{
      const saved=api.restore();
      if(saved && saved.report){
        clock=auditClock();
        if(clock.accept(saved)){
          api.renderReport(result,saved.report);
          show(stage,clock.view().text);
          show(hint,api.limitText||'');
        }
      }
    }catch{}
  }
  return ()=>{disposed=true;events.abort();stop();form.hidden=true;fallback.hidden=false};
}
