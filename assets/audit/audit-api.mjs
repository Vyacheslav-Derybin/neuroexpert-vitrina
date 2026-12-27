// Same-origin адаптер к Link Audit Hub (worker.mjs → /api/link-audit → audit-service).
// Протокол синхронный: POST /api/link-audit возвращает готовый краткий отчёт (demo),
// audit_id, quota и price_rub; GET /api/link-audit/{audit_id} — тот же отчёт по id.
// Промежуточных статусов, этапов и плана сервер не отдаёт, поэтому клиент показывает
// только прошедшее время до ответа. Ключ запроса передаётся как request_id.

const STORE_KEY='dy-audit-session-v1';
const DEFAULT_LIMIT_TEXT='Бесплатно · 1 проверка в сутки. Доступно сегодня: 1.';
const REQUEST_TIMEOUT_MS=95000;

function readStore(storage){
  try{
    const raw=storage?.getItem(STORE_KEY);
    const data=raw?JSON.parse(raw):null;
    return data&&typeof data==='object'&&!Array.isArray(data)?data:{};
  }catch{return {}}
}
function writeStore(storage,data){
  try{storage?.setItem(STORE_KEY,JSON.stringify(data))}catch{}
}
function h(tag,cls,text){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!==undefined&&text!==null&&text!=='')node.textContent=String(text);
  return node;
}
function clip(value,limit=2000){
  const text=String(value??'');
  return text.length>limit?text.slice(0,limit)+'…':text;
}
function plural(n,one,few,many){
  const a=Math.abs(n)%100,b=a%10;
  if(a>10&&a<20)return many;
  if(b>1&&b<5)return few;
  if(b===1)return one;
  return many;
}
function formatWhen(ms){
  const d=new Date(Number(ms)||Date.now());
  try{
    return new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'}).format(d);
  }catch{return d.toLocaleString('ru-RU')}
}
function formatChecked(value){
  const text=String(value??'').trim();
  const m=/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(text);
  return m?`${m[3]}.${m[2]}.${m[1]}, ${m[4]}:${m[5]}`:text;
}
function formatDuration(sec){
  const n=Math.max(0,Math.round(Number(sec)||0));
  if(n>=3600)return Math.ceil(n/3600)+' ч';
  if(n>=60)return Math.ceil(n/60)+' мин';
  return n+' с';
}
function resetText(quota){
  const retry=Number(quota?.retry_after_sec);
  if(Number.isFinite(retry)&&retry>0)return formatWhen(Date.now()+retry*1000);
  const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(quota?.reset_at||''));
  if(m)return `${m[4]}:${m[5]} ${m[3]}.${m[2]} (МСК)`;
  return '';
}
const FINDING_GROUPS=[
  {key:'isolation',re:/(coop|cross-origin|\bcors\b|\bcorp\b|\bcsp\b|изоляц|заголовк.*безопасн)/i,title:'Заголовки безопасности'},
  {key:'speed',re:/(скорост|lcp|cls|fcp|ttfb|загрузк|размер|оптимиз|медленн|сжат)/i,title:'Скорость загрузки'},
  {key:'index',re:/(robots|sitemap|canonical|индекс|мета|title|description|\bseo\b|поиск)/i,title:'Индексация и SEO'},
  {key:'conversion',re:/(кнопк|форм|\bcta\b|заявк|контакт|телефон|звон|запис)/i,title:'Путь заявки'},
  {key:'domain_age',re:/(возраст.*домен|домен.*возраст|whois)/i,title:'Возраст домена'},
];
export function groupFindings(findings){
  const list=Array.isArray(findings)?findings.filter(item=>item&&typeof item==='object'):[];
  const out=[]; const byKey=new Map();
  for(const item of list){
    const text=[item.title,item.what,item.recommendation].filter(Boolean).join(' ');
    const def=FINDING_GROUPS.find(g=>g.re.test(String(text)));
    const key=def?def.key:'other:'+(String(item.title||'').trim()||'прочее');
    const title=def?def.title:(String(item.title||'').trim()||'Замечание');
    if(!byKey.has(key)){ const group={key,title,items:[]}; byKey.set(key,group); out.push(group); }
    byKey.get(key).items.push(item);
  }
  return out.map(group=>{
    const order={critical:4,high:3,medium:2,low:1};
    const top=group.items.reduce((best,it)=>((order[String(it.severity||'').toLowerCase()]||0)>(order[String(best.severity||'').toLowerCase()]||0)?it:best),group.items[0]);
    const what=[...new Set(group.items.map(it=>String(it.what||'').trim()).filter(Boolean))].join(' ');
    const rec=[...new Set(group.items.map(it=>String(it.recommendation||'').trim()).filter(Boolean))][0]||'';
    return {key:group.key,title:group.title,count:group.items.length,severity:top.severity||'',what,recommendation:rec,items:group.items};
  });
}
function normalizedAction(text){
  return String(text||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
}
function actionsSimilar(a,b){
  const na=normalizedAction(a),nb=normalizedAction(b);
  if(!na||!nb)return false;
  if(na===nb)return true;
  const wa=new Set(na.split(' ').filter(w=>w.length>3)),wb=nb.split(' ').filter(w=>w.length>3);
  if(!wa.size||!wb.size)return false;
  const common=wb.filter(w=>wa.has(w)).length;
  return common/Math.min(wa.size,wb.length)>=0.6;
}
export function priorityActions(report,groups=groupFindings(report?.findings)){
  const out=[];
  const add=text=>{const value=String(text||'').trim(); if(!value)return; if(out.some(x=>actionsSimilar(x,value)))return; out.push(value);};
  for(const raw of Array.isArray(report?.recommendations_top3)?report.recommendations_top3:[])add(raw);
  const sorted=[...groups].sort((a,b)=>(b.severity?({critical:4,high:3,medium:2,low:1}[String(b.severity).toLowerCase()]||0):0)-(a.severity?({critical:4,high:3,medium:2,low:1}[String(a.severity).toLowerCase()]||0):0));
  for(const group of sorted){ if(group.key==='domain_age')continue; if(group.recommendation)add(group.recommendation); if(out.length>=3)break; }
  return out.slice(0,3);
}
const SEVERITY={critical:'Критично',high:'Важно',medium:'Средне',low:'Мелочь'};
const METRIC_STATUS={ok:'норма',warn:'внимание',fail:'проблема',info:'инфо'};
const WORKER_ERRORS={
  origin:'Запрос отклонён: откройте проверку на странице ai-deryabin.ru.',
  too_large:'Слишком большой запрос.',
  bad_json:'Сервис не принял запрос.',
  method:'Метод запроса не поддерживается.',
  not_found:'Сервис проверки не найден.',
  server_error:'Сервис диагностики временно недоступен. Попробуйте ещё раз через минуту.',
  not_configured:'Сервис диагностики временно недоступен.',
};

export function createAuditApi({fetchImpl=null,storage=globalThis.sessionStorage,timeoutMs=REQUEST_TIMEOUT_MS,now=()=>Date.now()}={}){
  let sequence=0;
  let priceRub=null;
  let quota=null;
  const rawFetch=(url,init)=>fetchImpl?fetchImpl(url,init):fetch(url,init);

  function quotaText(){
    if(!quota||!Number.isFinite(quota.used)||!Number.isFinite(quota.limit))return DEFAULT_LIMIT_TEXT;
    const left=Math.max(0,quota.limit-quota.used);
    if(left>0)return `Бесплатно · ${quota.limit} ${plural(quota.limit,'проверка','проверки','проверок')} в сутки. Доступно сегодня: ${left}.`;
    const when=resetText(quota);
    return 'Сегодня проверка уже использована.'+(when?` Следующая попытка — ${when}.`:' Следующая попытка — после сброса суточного лимита.');
  }
  function applyQuota(data){
    if(data&&data.quota&&typeof data.quota==='object'){
      quota={...data.quota};
      if(Number.isFinite(Number(data.retry_after_sec)))quota.retry_after_sec=Number(data.retry_after_sec);
      if(Number.isFinite(Number(data.price_rub)))priceRub=Number(data.price_rub);
      api.limitText=quotaText();
      return true;
    }
    if(Number.isFinite(Number(data?.price_rub)))priceRub=Number(data.price_rub);
    return false;
  }
  function jsonFrom(res,text){
    if(typeof text==='string'){try{return text?JSON.parse(text):null}catch{return null}}
    return null;
  }
  function limitMessage(data,res){
    const base=clip(data?.message||data?.detail||'',400).trim();
    const retry=Number(data?.retry_after_sec)||Number(res?.headers?.get?.('retry-after'))||0;
    if(base){
      if(retry>0&&!/через|следующ/i.test(base))return `${base} Следующая попытка — через ${formatDuration(retry)}.`;
      return base;
    }
    return retry>0
      ?`Лимит проверок на сегодня исчерпан. Следующая попытка — через ${formatDuration(retry)}.`
      :'Лимит проверок на сегодня исчерпан. Попробуйте позже.';
  }
  function failedMessage(data,res){
    const base=clip(data?.message||data?.detail||'',400).trim();
    if(base)return base;
    const code=WORKER_ERRORS[String(data?.error||'')];
    if(code)return code;
    if(res&&res.status>=500)return 'Сервис диагностики временно недоступен. Попробуйте ещё раз через минуту.';
    if(res&&res.status===400)return 'Проверьте ссылку: она должна быть публичной и корректной.';
    return 'Не удалось выполнить проверку. Проверьте ссылку и попробуйте ещё раз.';
  }
  function reportFrom(data){
    const demo=data?.demo;
    return demo&&typeof demo==='object'&&!Array.isArray(demo)?demo:null;
  }
  function networkFailure(timedOut){
    return timedOut
      ?{state:'timeout',message:'Сервис не ответил вовремя. Проверьте соединение и попробуйте ещё раз.'}
      :{state:'offline',message:'Нет связи с сервисом проверки. Проверьте интернет и попробуйте ещё раз.'};
  }
  async function call(url,init,{signal}={}){
    const ctl=new AbortController();
    let timedOut=false;
    const timer=setTimeout(()=>{timedOut=true;ctl.abort()},Math.max(10,Number(timeoutMs)||REQUEST_TIMEOUT_MS));
    const onAbort=()=>ctl.abort();
    if(signal)signal.addEventListener?.('abort',onAbort,{once:true});
    try{
      const res=await rawFetch(url,{...init,signal:ctl.signal});
      if(!res)return {offline:true};
      let text='';
      if(typeof res.text==='function')text=await res.text();
      else if(res.json)text=JSON.stringify(await res.json());
      return {res,data:jsonFrom(res,text)};
    }catch(err){
      if(timedOut)return {timedOut:true};
      if(signal?.aborted)throw err;
      return {offline:true};
    }finally{
      clearTimeout(timer);
      if(signal)signal.removeEventListener?.('abort',onAbort);
    }
  }

  const api={
    limitText:DEFAULT_LIMIT_TEXT,
    get exhausted(){
      return !!(quota&&Number.isFinite(quota.used)&&Number.isFinite(quota.limit)&&quota.used>=quota.limit);
    },
    get savedUrl(){
      const saved=readStore(storage);
      return typeof saved.url==='string'?saved.url:'';
    },
    lastResult(){
      const saved=readStore(storage);
      if(sizeofReport(saved.report)&&typeof saved.id==='string'&&saved.id)
        return {id:saved.id,report:saved.report,serverMs:Number(saved.savedAt)||now()};
      return null;
    },
    remember(url){
      const saved=readStore(storage);
      writeStore(storage,{...saved,url:String(url??'')});
    },
    restore(){
      const saved=readStore(storage);
      if(saved.quota&&typeof saved.quota==='object'){quota={...saved.quota};api.limitText=quotaText();}
      if(Number.isFinite(Number(saved.price_rub)))priceRub=Number(saved.price_rub);
      if(!sizeofReport(saved.report)||typeof saved.id!=='string'||!saved.id)return null;
      sequence+=1;
      const serverMs=Number(saved.savedAt)||now();
      return {id:saved.id,sequence,serverMs,receivedAt:serverMs,state:'done',report:saved.report};
    },
    async start(url,{requestKey,signal}={}){
      const localId=requestKey||('local-'+crypto.randomUUID());
      writeStore(storage,{...readStore(storage),url});
      const out=await call('/api/link-audit',{
        method:'POST',
        headers:{'content-type':'application/json','accept':'application/json'},
        credentials:'same-origin',
        body:JSON.stringify({url,request_id:localId}),
      },{signal});
      sequence+=1;
      const serverMs=now();
      if(out.offline||out.timedOut)return {id:localId,sequence,serverMs,...networkFailure(out.timedOut)};
      const {res,data}=out;
      if(res.ok&&data&&data.ok){
        const report=reportFrom(data);
        applyQuota(data);
        if(!report)return {id:localId,sequence,serverMs,state:'failed',message:'Сервис не вернул отчёт. Попробуйте ещё раз.'};
        if(typeof data.audit_id!=='string'||!data.audit_id)
          return {id:localId,sequence,serverMs,state:'failed',message:'Сервис не вернул идентификатор проверки.'};
        const id=data.audit_id;
        writeStore(storage,{url,id,report,quota,price_rub:priceRub,savedAt:serverMs});
        return {id,sequence,serverMs,receivedAt:serverMs,state:'done',message:'',report};
      }
      if(res.status===429){
        applyQuota(data);
        if(!quota)quota={used:1,limit:1};
        writeStore(storage,{...readStore(storage),url,quota});
        return {id:localId,sequence,serverMs,state:'limited',message:limitMessage(data,res)};
      }
      if(res.status===404)return {id:localId,sequence,serverMs,state:'expired',message:'Отчёт не найден или срок его хранения истёк.'};
      if(res.status===400||res.status===422)return {id:localId,sequence,serverMs,state:'invalid',message:failedMessage(data,res)};
      return {id:localId,sequence,serverMs,state:'failed',message:failedMessage(data,res)};
    },
    async status(id,{signal}={}){
      const out=await call('/api/link-audit/'+encodeURIComponent(id),{
        method:'GET',
        headers:{'accept':'application/json'},
        credentials:'same-origin',
        cache:'no-store',
      },{signal});
      sequence+=1;
      const serverMs=now();
      if(out.offline||out.timedOut)return {id,sequence,serverMs,...networkFailure(out.timedOut)};
      const {res,data}=out;
      if(res.ok&&data&&data.ok){
        const report=reportFrom(data);
        applyQuota(data);
        if(!report)return {id,sequence,serverMs,state:'failed',message:'Сервис не вернул отчёт.'};
        writeStore(storage,{...readStore(storage),id,report,savedAt:serverMs});
        return {id,sequence,serverMs,receivedAt:serverMs,state:'done',message:'',report};
      }
      if(res.status===404)return {id,sequence,serverMs,state:'expired',message:'Отчёт не найден или срок его хранения истёк.'};
      if(res.status===429){applyQuota(data);return {id,sequence,serverMs,state:'limited',message:limitMessage(data,res)};}
      return {id,sequence,serverMs,state:'failed',message:failedMessage(data,res)};
    },
    renderReport(container,report,options={}){
      if(!container||!report||typeof report!=='object')throw new TypeError('Нет отчёта');
      const wrap=h('article','dy-report');
      const id=clip(report.id||'',120);
      const checkedAt=Number.isFinite(Number(options.receivedAt))
        ?formatWhen(Number(options.receivedAt))
        :formatChecked(report.checked_at);
      const meta=[];
      if(report.format_label)meta.push(clip(report.format_label,80));
      if(checkedAt)meta.push('Проверено: '+checkedAt);
      if(Number(report.duration_ms)>0)meta.push('Заняло '+(Math.round(Number(report.duration_ms)/100)/10).toString().replace('.',',')+' с');

      if(report.url){
        const line=h('p','dy-report-url');
        line.append('Проверенный адрес: ');
        line.append(h('b',null,clip(report.url,300)));
        wrap.append(line);
      }
      if(meta.length)wrap.append(h('p','dy-report-meta',meta.join(' · ')));
      if(report.verdict)wrap.append(h('p','dy-report-verdict',clip(report.verdict,600)));
      if(report.partial)wrap.append(h('p','dy-report-note','Проверка неполная: часть данных недоступна, оценка ниже полной.'));

      const scores=report.scores;
      if(scores&&Number.isFinite(Number(scores.total))){
        const score=h('p','dy-report-score');
        score.append('Оценка: ');
        score.append(h('b',null,String(scores.total)+' из 100'));
        if(scores.grade)score.append(' · '+clip(scores.grade,4));
        wrap.append(score);
        wrap.append(h('p','dy-report-note','Оценка — ориентир по проверкам страницы, а не прогноз продаж. Краткий отчёт бесплатный; полный отчёт — по запросу.'));
      }

      const metrics=Array.isArray(report.metrics)?report.metrics.filter(m=>m&&typeof m==='object').slice(0,5):[];
      if(metrics.length){
        const block=h('section','dy-report-block');
        block.append(h('h4','dy-report-sub','Что показала проверка'));
        const list=h('ul','dy-report-metrics');
        for(const metric of metrics){
          const li=h('li','dy-report-metric');
          li.append(h('span','dy-report-metric-label',clip(metric.label||metric.key,120)));
          if(metric.value!==undefined&&metric.value!==null&&String(metric.value)!=='')
            li.append(h('span','dy-report-metric-value',clip(metric.value,120)));
          const status=METRIC_STATUS[String(metric.status||'').toLowerCase()];
          if(status)li.append(h('span','dy-report-metric-status',status));
          list.append(li);
        }
        block.append(list);
        wrap.append(block);
      }

      const findings=Array.isArray(report.findings)?report.findings: [];
      const grouped=groupFindings(findings).slice(0,5);
      if(grouped.length){
        const block=h('section','dy-report-block');
        block.append(h('h4','dy-report-sub','Что нашёл'));
        const list=h('ul','dy-report-findings');
        for(const item of grouped){
          const li=h('li','dy-report-finding');
          const title=h('div','dy-report-finding-head');
          const sev=SEVERITY[String(item.severity||'').toLowerCase()];
          if(sev)title.append(h('span','dy-report-sev',sev));
          title.append(h('strong',null,clip(item.title,200)));
          if(item.count>1)title.append(h('span','dy-report-count',item.count+' замечания'));
          li.append(title);
          if(item.what)li.append(h('p',null,clip(item.what,600)));
          if(item.recommendation){
            const rec=h('p','dy-report-rec');
            rec.append(h('span',null,'Что сделать: '));
            rec.append(clip(item.recommendation,500));
            li.append(rec);
          }
          if(item.key==='domain_age')li.append(h('p','dy-report-note','Возраст домена — справочный факт: сам по себе он не доказывает потерю заявок.'));
          list.append(li);
        }
        block.append(list);
        wrap.append(block);
      }

      const actions=priorityActions(report,grouped);
      if(actions.length){
        const block=h('section','dy-report-block');
        block.append(h('h4','dy-report-sub','Что сделать в первую очередь'));
        const list=h('ol','dy-report-actions');
        for(const text of actions)list.append(h('li',null,clip(text,500)));
        block.append(list);
        wrap.append(block);
      }

      const fullUrl=typeof report.full_url==='string'?report.full_url:'';
      if(/^\/(?!\/)/.test(fullUrl)||/^https:\/\//i.test(fullUrl)){
        const p=h('p','dy-report-full');
        const a=h('a',null,'Открыть полный отчёт');
        a.href=fullUrl;
        if(/^https:\/\//i.test(fullUrl)){a.target='_blank';a.rel='noopener'}
        p.append(a);
        wrap.append(p);
      }else if(priceRub!==null&&priceRub>0&&Array.isArray(report.locked_sections)&&report.locked_sections.length){
        const note=h('p','dy-report-note');
        note.textContent='В полный отчёт входит: '+report.locked_sections.map(s=>clip(s,120)).join('; ')+'. Стоимость — '+priceRub+' ₽.';
        wrap.append(note);
      }

      const links=h('div','dy-report-links');
      const discuss=h('a','dy-report-cta');
      const task=id?'Исправления по отчёту аудита '+id:'Исправления по отчёту аудита';
      discuss.href='/contacts/?task='+encodeURIComponent(task);
      discuss.textContent='Обсудить исправления';
      links.append(discuss);
      if(api.exhausted){
        links.append(h('p','dy-report-note','Проверка другой ссылки станет доступна после сброса лимита.'));
      }else{
        const again=h('button','dy-report-again','Проверить другую ссылку');
        again.type='button';
        again.addEventListener('click',()=>{
          const saved=readStore(storage);
          writeStore(storage,{...(saved.quota?{quota:saved.quota}:{}),...(saved.url?{url:saved.url}:{})});
          if(typeof options.onAgain==='function')options.onAgain();
          container.replaceChildren();
          const field=document.getElementById('audit-url');
          if(field){field.value='';field.readOnly=false;field.focus();field.dispatchEvent(new Event('input',{bubbles:true}))}
        });
        links.append(again);
      }
      wrap.append(links);

      container.replaceChildren(wrap);
    }
  };
  return api;
}

function sizeofReport(report){
  return !!(report&&typeof report==='object'&&!Array.isArray(report)&&Object.keys(report).length);
}
