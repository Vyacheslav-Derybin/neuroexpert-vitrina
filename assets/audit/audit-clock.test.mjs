import {strict as assert} from 'node:assert';
import {auditClock} from './audit-clock.mjs';
let time = 0;
const clock = () => auditClock(()=>time);
const e = {id:'a',sequence:1,state:'running',serverMs:5000,startedMs:5000,planMs:65000};
const a=clock();
assert.equal(a.view().state,'starting');
a.accept(e);
assert.equal(a.view().seconds,60);
time=1001;
assert.equal(a.view().seconds,59);
time=46000;
assert.equal(a.view().seconds,14);
assert.equal(a.accept({...e,sequence:2,serverMs:51000,etaMs:60000}),true);
assert.equal(a.view().seconds,9);
assert.equal(a.accept({...e,sequence:1}),false);
assert.equal(a.accept({...e,sequence:3,id:'another'}),false);
time=56000;
assert.equal(a.view().seconds,0);
assert.equal(a.view().state,'running');
a.accept({...e,sequence:3,serverMs:62000,state:'done'});
assert.equal(a.view().seconds,undefined);
assert.equal(a.accept({...e,sequence:4,serverMs:63000}),false);
for(const state of ['done','failed','expired','limited','cancelled']){
  const b=clock();b.accept(e);time+=19000;
  b.accept({...e,state,serverMs:24000,sequence:2});
  assert.equal(b.view().state,state);assert.equal(b.view().seconds,undefined);
}
const c=clock();c.accept({...e,planMs:null});time+=15000;
assert.match(c.view().text,/15 с/);
console.log('OK · план, уточнение, округление, фон, задержка, ранний ответ, ошибки, порядок статусов');
// Синхронный протокол: до ответа сервера показывается только прошедшее время.
let localTime = 1000;
const d = auditClock(() => localTime);
assert.equal(d.view().state, 'starting');
assert.equal(d.view().text, 'Запускаю проверку…');
assert.equal(d.begin(), true);
assert.equal(d.view().text, 'Идёт проверка · прошло 0 с');
localTime = 3900;
assert.equal(d.view().seconds, 2);
assert.equal(d.view().text, 'Идёт проверка · прошло 2 с');
assert.equal(d.begin(), false);
assert.equal(d.accept({...e, id: 'd', sequence: 1, state: 'done', serverMs: 5000}), true);
assert.equal(d.view().state, 'done');
assert.equal(d.accept({...e, id: 'd', sequence: 2, state: 'done', serverMs: 6000}), false);
for (const [state, text] of [['invalid', /Ссылка не принята/], ['offline', /Нет связи/], ['timeout', /не ответил/]]) {
  const f = auditClock(() => 0);
  f.accept({...e, id: 'f', state, sequence: 1, serverMs: 1000});
  assert.equal(f.view().state, state);
  assert.match(f.view().text, text);
}
console.log('OK · локальный отсчёт до ответа и состояния invalid/offline/timeout');
