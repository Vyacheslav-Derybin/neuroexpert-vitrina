'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const scenes=[
 {en:'Friends don’t lie.',ru:'Друзья не лгут.',ask:'Что значит эта фраза?',answers:['Друзья не лгут.','Друзья не спорят.','Друзья не уходят.'],correct:0,note:'Здесь lie значит «лгать». Попробуйте ответить герою фразой «I’ll tell you the truth» — «Я скажу тебе правду».'},
 {en:'How do you spell it?',ru:'Как оно пишется?',ask:'Чего ждёт собеседник?',answers:['Перевода слова','Примера в предложении','Чтобы слово назвали по буквам'],correct:2,note:'Глагол spell значит «произносить по буквам». Если вас спросили о Лондоне, ответьте «L-O-N-D-O-N».'},
 {en:'Mornings are for coffee and contemplation.',ru:'Утро — для кофе и созерцания.',ask:'Как герой любит начинать день?',answers:['В спешке по дороге на работу','За чашкой кофе и размышлениями','За оживлённой беседой'],correct:1,note:'Contemplation — это созерцание или глубокое размышление. А что вы любите делать утром? Закончите фразу «Mornings are for…».'}
];
const stills=$$('.still img'),strap=$('#titleLine'),bar=$('#motion'),shelf=$('.cinema');
let film,idx=0,translated=false,heroRu=false,paused=reduce.matches;
function menu(on){
 $('.burger').setAttribute('aria-expanded',String(on));
 $('.burger').setAttribute('aria-label',on?'Закрыть меню':'Открыть меню');
 $('header').classList.toggle('open',on);
}
$('.burger').onclick=e=>{
 const on=!$('header').classList.contains('open');menu(on);
 if(on&&!e.detail)$('nav a').focus();
};
document.addEventListener('click',e=>{if(!e.target.closest('.burger'))menu(false)});
$('header').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('header').contains(e.relatedTarget))menu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('header').classList.contains('open')){menu(false);$('.burger').focus()}
 if(e.target.closest('.cinema,.projector')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
});
function playState(value){
 paused=value;
 bar.setAttribute('aria-label',paused?'Включить анимацию':'Остановить анимацию');
 bar.setAttribute('aria-pressed',String(!paused));
 bar.querySelector('use').setAttribute('href',paused?'#play':'#pause');
 if(film)film.pause(paused);
}
bar.onclick=()=>playState(!paused);
reduce.addEventListener('change',()=>playState(reduce.matches));
playState(paused);
document.documentElement.style.setProperty('--closing','url("'+stills[2].src+'")');
function heroText(){
 const text=heroRu?scenes[idx].ru:scenes[idx].en;
 strap.firstElementChild.textContent=text;
 strap.firstElementChild.lang=heroRu?'ru':'en';
 strap.setAttribute('aria-label',text+' '+(heroRu?'Вернуть оригинал':'Показать перевод реплики'));
 strap.setAttribute('aria-pressed',String(heroRu));strap.classList.toggle('long',text.length>22);
 if(!reduce.matches)strap.firstElementChild.animate([{opacity:.25},{opacity:1}],{duration:280});
}
strap.onclick=()=>{heroRu=!heroRu;heroText()};
const changeTranslation=(show)=>{
 translated=show;
 $('#translation').textContent=scenes[idx].ru;
 $('#translation').hidden=!show;
 $('#show span').textContent=show?'Скрыть перевод':'Показать перевод';
 $('#show').setAttribute('aria-expanded',String(show));
};
$('#show').onclick=()=>changeTranslation(!translated);
function quiz(){
 const ex=scenes[idx];
 $('#reply').replaceChildren();$('#again').hidden=true;
 $('#question').textContent=ex.ask;
 $$('#options button').forEach((btn,k)=>{
  btn.disabled=false;btn.textContent=ex.answers[k];btn.className='';btn.removeAttribute('aria-pressed');
  btn.onclick=()=>{
    $$('#options button').forEach((el,j)=>{
      el.disabled=true;el.setAttribute('aria-pressed',String(k===j));
      if(j===ex.correct)el.className='correct';else if(j===k)el.className='incorrect';
    });
    const good=k===ex.correct;
    let label=document.createElement('b');
    label.textContent=good?'Верно! ':('Верный ответ — «'+ex.answers[ex.correct].replace(/[.]$/,'')+'». ');
    $('#reply').replaceChildren(label,ex.note);$('#again').hidden=false;
    changeTranslation(true);$('#retry').focus({preventScroll:true});
  }
 });
}
function move(direction){
 idx=(idx+direction+scenes.length)%scenes.length;
 if(film)film.select(idx,direction);
 heroText();
 stills.forEach((image,k)=>{image.hidden=k!==idx});
 if(!reduce.matches)stills[idx].animate([{opacity:.5},{opacity:1}],{duration:360});
 $('#quote').textContent=scenes[idx].en;$('#number').textContent='0'+(idx+1);
 changeTranslation(false);quiz();
}
$('#prev').onclick=$('#rewind').onclick=()=>move(-1);
$('#next').onclick=$('#forward').onclick=()=>move(1);
$('#another').onclick=()=>{move(1);$('#options button').focus({preventScroll:true})};
$('#retry').onclick=()=>{quiz();changeTranslation(false);$('#options button').focus({preventScroll:true})};
for(const el of [shelf,$('.still')]){
 let touch=null;
 el.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
 el.addEventListener('touchend',e=>{if(!touch)return;let dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;touch=null;if(Math.abs(dx)>44&&Math.abs(dx)>1.65*Math.abs(dy))move(dx<0?1:-1)},{passive:true});
}
heroText();quiz();
Promise.all(stills.map(img=>img.decode())).then(()=>{
 film=Reel.mount($('#ribbon'),stills,reduce);film.pause(paused);
 if(idx!==0)film.select(idx,1);
}).catch(()=>{
 const image=stills.find(el=>el.naturalWidth);
 if(!image)return;
 shelf.style.setProperty('background','linear-gradient(to right, var(--night),transparent 42%),url("'+image.src+'") 50% 50% / cover');
 bar.hidden=true;
});
const examples=[
 ['Как переспросить','How do you spell it?','Как оно пишется?','Вы записываете имя собеседника. Попросите его произнести имя по буквам, а затем назовите своё.'],
 ['Похожие слова','Live or leave?','Жить или уезжать?','Сравните гласные в live и leave. Расскажите, где вы живёте и когда собираетесь уехать.'],
 ['Смысл и интонация','Don’t take it so personally, okay?','Не принимай это на свой счёт, хорошо?','Скажите фразу сначала с раздражением, затем с участием. Обсудите, как интонация меняет смысл разговора.']
];
const levels=$$('[data-level]');
levels.forEach((el,i)=>el.onclick=()=>{
 levels.forEach((v,j)=>v.setAttribute('aria-pressed',String(i===j)));
 ['topic','line','ru','exercise'].forEach((id,j)=>$('#'+id).textContent=examples[i][j]);
 if(!reduce.matches)$('.ticketText').animate([{opacity:.25,transform:'translateX(12px)'},{opacity:1,transform:'none'}],{duration:280});
});
const plans=$$('[name=plan]'),format=$('#format'),form=$('#signup form'),result=$('.success'),fields=[$('#name'),$('#contact')];
function choose(i){
  if(form.hidden){form.hidden=false;result.hidden=true}
  plans[i].checked=true;format.value=String(i);
  $('#continue').textContent=['Выбрать пробный урок','Выбрать личный урок','Выбрать клуб'][i];
}
$('#trial').onclick=()=>choose(0);
$('#continue').onclick=()=>choose(format.selectedIndex);
plans.forEach((el,i)=>el.onchange=()=>choose(i));
format.onchange=()=>choose(format.selectedIndex);
function valid(el){
  const str=el.value.trim();
  let msg='';
  if(el.id==='name'){
    if(!str)msg='Введите имя.';
    else if(!/^[\p{L}][\p{L}’' -]*$/u.test(str)||str.replace(/[^\p{L}]/gu,'').length<2)msg='Введите имя из двух или более букв.';
  }else if(!str)msg='Укажите Telegram или электронную почту.';
  else if(!/^@[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(str)&&!(/^[^\s@.]+(?:\.[^\s@.]+)*@[\p{L}0-9](?:[\p{L}0-9-]*[\p{L}0-9])?(?:\.[\p{L}0-9-]+)*\.[\p{L}]{2,}$/u.test(str)))msg='Пример контакта — @username или mail@example.com.';
  $('#'+el.id+'-err').textContent=msg;el.setAttribute('aria-invalid',String(!!msg));return !msg;
}
fields.forEach(el=>{el.oninput=()=>{if(el.hasAttribute('aria-invalid'))valid(el)};el.onblur=()=>{if(el.value)valid(el)}});
form.addEventListener('submit',e=>{
  e.preventDefault();
  const problems=fields.filter(el=>!valid(el));if(problems.length){problems[0].focus();return}
  $('#done').textContent=format.selectedOptions[0].textContent;
  fields.forEach(el=>{el.value='';el.removeAttribute('aria-invalid')});
  form.hidden=true;result.hidden=false;result.focus({preventScroll:true});result.scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'});
});
$('#reset').onclick=()=>{choose(0);fields[0].focus()};



/* ── ИИ-репетитор (Refuseless через /api/tutor, офлайн-демо при сбое) ───── */
(function(){
 const log=$('#tutorLog'),form=$('#tutorForm'),input=$('#tutorInput'),send=$('#tutorSend'),status=$('#tutorStatus');
 if(!log||!form||!input||!send)return;
 const history=[];let busy=false;
 const offline=[
  [/live.*leave|leave.*live/,'Live [lɪv] — «жить, проживать»: I live in Moscow. Leave [liːv] — «уезжать, покидать»: I leave tomorrow. Гласный в leave длиннее.\n\nМини-упражнение: переведи «Она уезжает из Лондона».'],
  [/i am agree|am agree/,'Правильно: I agree — «Я согласен». Глагол agree не требует am: I agree with you. Если нужно «полностью согласен», скажите I totally agree.\n\nМини-упражнение: переведи «Я не согласен».'],
  [/spell|по буквам/,'How do you spell it? — «Как это пишется?» Ответ можно начать так: It’s L-O-N-D-O-N. В английском принято называть имя или слово по буквам, если собеседник его не знает.\n\nМини-упражнение: произнесите по буквам своё имя.'],
  [/morning|утро|coffee/,'Mornings are for coffee and contemplation — «Утро — для кофе и созерцания». Contemplation значит «размышление, созерцание».\n\nМини-упражнение: закончите фразу Mornings are for…'],
  [/friends|lie|лгут/,'Friends don’t lie — «Друзья не лгут». Lie здесь глагол «лгать», а не «лежать».\n\nМини-упражнение: как сказать «Я скажу тебе правду»? Подсказка: I’ll tell you the….'],
  [/произно|звучан|ударени/,'В английском ударение часто меняет смысл. Например, LIVE может читаться [lɪv] «жить» и [laɪv] «в прямом эфире». Повторите фразу за героем по частям: сначала медленно, потом в его темпе.\n\nМини-упражнение: скажите I live in Moscow, затем I’m live on air.'],
 ];
 function fallback(q){
  const s=q.toLowerCase().replace(/ё/g,'е');
  for(const [re,a] of offline){if(re.test(s))return a;}
  return 'Хороший вопрос! В демо-режиме я могу разобрать слово или фразу из сцены: напишите её по-английски, и я объясню смысл и дам короткое упражнение.\n\nНапример, спросите: «В чём разница между live и leave?»';
 }
 function bubble(role,text,pending){
  const wrap=document.createElement('div');
  wrap.className='tutorMsg tutorMsg--'+role+(pending?' tutorMsg--pending':'');
  const who=document.createElement('span');who.className='tutorWho';who.textContent=role==='ai'?'Кира · ИИ-репетитор':'Вы';
  const p=document.createElement('p');p.textContent=text;
  wrap.append(who,p);log.append(wrap);log.scrollTop=log.scrollHeight;return wrap;
 }
 function setBusy(v){
  busy=v;send.disabled=v;input.disabled=v;form.setAttribute('aria-busy',String(v));
 }
 function setStatus(t){if(status)status.textContent=t;}
 async function ask(text){
  const question=String(text||'').trim().slice(0,500);
  if(!question||busy)return;
  input.value='';bubble('user',question);history.push({role:'user',content:question});
  const pending=bubble('ai','Печатаю…',true);
  setBusy(true);setStatus('Кира думает…');
  let reply='',usedFallback=false;
  if(location.protocol!=='file:'){
   const ctl=typeof AbortController!=='undefined'?new AbortController():null;
   const timer=ctl?setTimeout(()=>ctl.abort(),26000):null;
   try{
    const res=await fetch('/api/tutor',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages:history.slice(-8)}),signal:ctl?ctl.signal:undefined});
    const data=await res.json().catch(()=>null);
    if(!res.ok||!data||!data.ok||!data.reply)throw new Error((data&&data.error)||('http_'+res.status));
    reply=String(data.reply).slice(0,1600);
   }catch(e){usedFallback=true;}
   finally{if(timer)clearTimeout(timer);}
  }else usedFallback=true;
  if(!reply){reply=fallback(question);usedFallback=true;}
  pending.classList.remove('tutorMsg--pending');
  pending.querySelector('p').textContent=reply;
  log.scrollTop=log.scrollHeight;
  history.push({role:'assistant',content:reply});
  if(history.length>10)history.splice(0,history.length-10);
  setBusy(false);
  setStatus(usedFallback?'Демо-режим: ИИ временно недоступен, ответ из подсказок.':'Готово. Спросите ещё что-нибудь.');
  input.focus({preventScroll:true});
 }
 form.addEventListener('submit',e=>{e.preventDefault();ask(input.value);});
 $$('.tutorChip').forEach(btn=>btn.addEventListener('click',()=>ask(btn.textContent)));
})();
