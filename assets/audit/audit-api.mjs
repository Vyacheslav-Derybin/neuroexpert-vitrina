// Same-origin адаптер к Link Audit Hub (worker.mjs → /api/link-audit).
// Сервис синхронный: POST возвращает готовый краткий отчёт, GET — тот же отчёт по id.

const STORE_KEY='dy-audit-session-v1';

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
const SEVERITY={critical:'Критично',high:'Важно',medium:'Средне',low:'Мелочь'};

export function createAuditApi({fetchImpl=null,storage=globalThis.sessionStorage}={}){
  const request=(url,init)=>fetchImpl?fetchImpl(url,init):fetch(url,init);
  let sequence=0;
  let priceRub=null;
  let quota=null;

  function quotaText(){
    if(!quota||!Number.isFinite(quota.used)||!Number.isFinite(quota.limit))return '';
    let text=`Проверок за сегодня: ${quota.used} из ${quota.limit}.`;
    if(quota.used>=quota.limit)text+=' Лимит исчерпан, следующая попытка — после сброса лимита.';
    return text;
  }
  function applyQuota(data){
    if(data&&data.quota&&typeof data.quota==='object'){
      quota=data.quota;
      if(Number.isFinite(Number(data.price_rub)))priceRub=Number(data.price_rub);
      api.limitText=quotaText();
    }else if(Number.isFinite(Number(data?.price_rub))){
      priceRub=Number(data.price_rub);
    }
  }
  async function parseJson(res){
    try{
      const text=await res.text();
      return text?JSON.parse(text):null;
    }catch{return null}
  }
  function limitMessage(data,res){
    const base=clip(data?.message||data?.detail||'',400);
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
    const base=clip(data?.message||data?.detail||data?.error||'',400);
    if(base)return base;
    if(res&&res.status>=500)return 'Сервис диагностики временно недоступен. Попробуйте ещё раз через минуту.';
    if(res&&res.status===429)return 'Лимит проверок на сегодня исчерпан. Попробуйте позже.';
    return 'Не удалось выполнить проверку. Проверьте ссылку и попробуйте ещё раз.';
  }
  function reportFrom(data){
    const demo=data?.demo;
    return demo&&typeof demo==='object'&&!Array.isArray(demo)?demo:null;
  }

  const api={
    limitText:'Проверка бесплатная и без входа. Дневной лимит покажу после запуска.',
    get savedUrl(){
      const saved=readStore(storage);
      return typeof saved.url==='string'?saved.url:'';
    },
    remember(url){
      const saved=readStore(storage);
      writeStore(storage,{...saved,url:String(url??'')});
    },
    restore(){
      const saved=readStore(storage);
      if(!saved||typeof saved.id!=='string'||!saved.id||!saved.report||typeof saved.report!=='object')return null;
      if(saved.quota)quota=saved.quota;
      if(Number.isFinite(Number(saved.price_rub)))priceRub=Number(saved.price_rub);
      api.limitText=quotaText();
      sequence+=1;
      return {id:saved.id,sequence,serverMs:Date.now(),state:'done',report:saved.report};
    },
    async start(url,{requestKey,signal}={}){
      const localId=requestKey||('local-'+crypto.randomUUID());
      writeStore(storage,{url});
      let res;
      try{
        res=await request('/api/link-audit',{
          method:'POST',
          headers:{'content-type':'application/json','accept':'application/json'},
          credentials:'same-origin',
          body:JSON.stringify({url}),
          signal
        });
      }catch(err){
        if(err&&err.name==='AbortError')throw err;
        throw err;
      }
      const data=await parseJson(res);
      sequence+=1;
      const serverMs=Date.now();
      if(res.ok&&data&&data.ok){
        const report=reportFrom(data);
        applyQuota(data);
        if(!report){
          return {id:localId,sequence,serverMs,state:'failed',message:'Сервис не вернул отчёт. Попробуйте ещё раз.'};
        }
        if(typeof data.audit_id!=='string'||!data.audit_id){
          return {id:localId,sequence,serverMs,state:'failed',message:'Сервис не вернул идентификатор проверки.'};
        }
        const id=data.audit_id;
        writeStore(storage,{url,id,report,price_rub:priceRub,quota});
        return {id,sequence,serverMs,state:'done',message:'',report};
      }
      if(res.status===429){
        applyQuota(data);
        return {id:localId,sequence,serverMs,state:'limited',message:limitMessage(data,res)};
      }
      if(res.status===404){
        return {id:localId,sequence,serverMs,state:'expired',message:'Отчёт не найден или срок его хранения истёк.'};
      }
      return {id:localId,sequence,serverMs,state:'failed',message:failedMessage(data,res)};
    },
    async status(id,{signal}={}){
      const res=await request('/api/link-audit/'+encodeURIComponent(id),{
        method:'GET',
        headers:{'accept':'application/json'},
        credentials:'same-origin',
        cache:'no-store',
        signal
      });
      const data=await parseJson(res);
      sequence+=1;
      const serverMs=Date.now();
      if(res.ok&&data&&data.ok){
        const report=reportFrom(data);
        applyQuota(data);
        if(!report)return {id,sequence,serverMs,state:'failed',message:'Сервис не вернул отчёт.'};
        return {id,sequence,serverMs,state:'done',message:'',report};
      }
      if(res.status===404)return {id,sequence,serverMs,state:'expired',message:'Отчёт не найден или срок его хранения истёк.'};
      if(res.status===429)return {id,sequence,serverMs,state:'limited',message:limitMessage(data,res)};
      return {id,sequence,serverMs,state:'failed',message:failedMessage(data,res)};
    },
    renderReport(container,report){
      if(!container||!report||typeof report!=='object')throw new TypeError('Нет отчёта');
      const wrap=h('article','dy-report');
      const id=clip(report.id||'',120);
      const checked=formatChecked(report.checked_at);
      const meta=[];
      if(report.format_label)meta.push(clip(report.format_label,80));
      if(checked)meta.push('Проверено: '+checked);
      if(Number(report.duration_ms)>0)meta.push('Заняло '+(Math.round(Number(report.duration_ms)/100)/10).toString().replace('.',',')+' с');

      if(report.url){
        const line=h('p','dy-report-url');
        line.append('Проверенный адрес: ');
        line.append(h('b',null,clip(report.url,300)));
        wrap.append(line);
      }
      if(meta.length)wrap.append(h('p','dy-report-meta',meta.join(' · ')));
      if(report.verdict)wrap.append(h('p','dy-report-verdict',clip(report.verdict,600)));
      if(report.partial)wrap.append(h('p','dy-report-note','Часть данных недоступна: отчёт неполный.'));

      const scores=report.scores;
      if(scores&&Number.isFinite(Number(scores.total))){
        const score=h('p','dy-report-score');
        score.append('Оценка: ');
        score.append(h('b',null,String(scores.total)+' из 100'));
        if(scores.grade)score.append(' · '+clip(scores.grade,4));
        wrap.append(score);
      }

      const findings=Array.isArray(report.findings)?report.findings.slice(0,5):[];
      if(findings.length){
        const block=h('section','dy-report-block');
        block.append(h('h4','dy-report-sub', 'Что нашёл'));
        const list=h('ul','dy-report-findings');
        for(const item of findings){
          if(!item||typeof item!=='object')continue;
          const li=h('li','dy-report-finding');
          const title=h('div','dy-report-finding-head');
          const sev=SEVERITY[String(item.severity||'').toLowerCase()];
          if(sev)title.append(h('span','dy-report-sev',sev));
          title.append(h('strong',null,clip(item.title,200)));
          li.append(title);
          if(item.what)li.append(h('p',null,clip(item.what,600)));
          if(item.recommendation){
            const rec=h('p','dy-report-rec');
            rec.append(h('span',null,'Что сделать: '));
            rec.append(clip(item.recommendation,500));
            li.append(rec);
          }
          list.append(li);
        }
        block.append(list);
        wrap.append(block);
      }

      const actions=Array.isArray(report.recommendations_top3)?report.recommendations_top3.slice(0,3).filter(x=>typeof x==='string'&&x.trim()):[];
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
      const again=h('button','dy-report-again','Проверить другую ссылку');
      again.type='button';
      again.addEventListener('click',()=>{
        const root=document.getElementById('quick-audit');
        const saved=readStore(storage);
        writeStore(storage,saved.url?{url:saved.url}:{});
        container.replaceChildren();
        const phase=root?.querySelector('[data-phase]');
        if(phase)phase.textContent='';
        const field=root?.querySelector('input');
        if(field){field.value='';field.readOnly=false;field.focus();field.dispatchEvent(new Event('input',{bubbles:true}))}
      });
      links.append(discuss,again);
      wrap.append(links);

      container.replaceChildren(wrap);
    }
  };
  return api;
}
