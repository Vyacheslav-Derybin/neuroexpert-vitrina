import {strict as assert} from 'node:assert';
import {validateAddress, address} from './audit-form.mjs';

let okCount = 0, badCount = 0;
const ok = (raw, url, kind) => {
  okCount += 1;
  const r = validateAddress(raw);
  assert.equal(r.ok, true, raw);
  if (url) assert.equal(r.url, url);
  if (kind) assert.equal(r.kind, kind);
  return r;
};
const bad = (raw, reason) => {
  badCount += 1;
  const r = validateAddress(raw);
  assert.equal(r.ok, false, raw);
  assert.match(r.reason, reason, raw);
  assert.equal(address(raw), null);
  return r;
};

ok('example.ru', 'https://example.ru/', 'site');
ok('  example.ru/test?x=1  ', 'https://example.ru/test?x=1', 'site');
ok('https://site.ru/path/#frag', 'https://site.ru/path/', 'site');
ok('http://site.ru', 'http://site.ru/', 'site');
ok('@Deryabin_ai', 'https://t.me/Deryabin_ai', 'tg_channel');
ok('@myTestBot', 'https://t.me/myTestBot', 'tg_bot');
ok('t.me/Deryabin_ai', 'https://t.me/Deryabin_ai', 'tg_channel');
ok('t.me/s/openchannel', 'https://t.me/s/openchannel', 'tg_channel');
ok('t.me/myb_bot/app', 'https://t.me/myb_bot/app', 'tg_bot');
ok('youtube.com/watch?v=1', 'https://youtube.com/watch?v=1', 'page');
const cyr = ok('  пример.рф/услуги  ');
assert.match(cyr.url, /^https:\/\/xn--e1afmkfd\.xn--p1ai\//);
assert.ok(cyr.url.includes('/'), 'путь сохранён');

bad('', /Вставьте ссылку/);
bad('   ', /Вставьте ссылку/);
bad('безссылки', /Проверьте домен/);
bad('без ссылки', /пробелов/);
bad('two words.ru', /пробелов/);
bad('ftp://example.ru', /http:\/\/ и https:\/\//);
bad('mailto:test@example.ru', /http:\/\/ и https:\/\//);
bad('https://user:pass@example.ru', /логином/);
bad('https://example.ru:8080/', /порт/);
bad('http://127.0.0.1/', /IP-адреса/);
bad('https://example', /домен/);
bad('t.me/+invite', /Приватные/);
bad('t.me/joinchat/abc', /Приватные/);
bad('t.me/', /Укажите канал/);
bad('@ab', /username/);
bad('t.me/s/shortbot', /бота/);
bad('t.me/' + 'x'.repeat(40), /имя канала/);
bad('a'.repeat(2049), /длинная/);

console.log('OK · ' + okCount + ' допустимых адресов, ' + badCount + ' причин отказа, формат определён заранее');
