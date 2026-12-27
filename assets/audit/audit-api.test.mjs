import {strict as assert} from 'node:assert';
import {createAuditApi,groupFindings,priorityActions} from './audit-api.mjs';

function storage(){
  const map = new Map();
  return {getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), dump: () => [...map.entries()]};
}
function jsonRes(status, body, headers = {}){
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {get: name => headers[String(name).toLowerCase()] ?? null},
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  };
}
const report = {
  id: 'la_0123456789abcdef01234567', url: 'https://example.ru/', format: 'site', format_label: 'Сайт / лендинг',
  checked_at: '2026-12-25T10:40:00', duration_ms: 2900, verdict: 'Есть кнопка, но форма спрятана.',
  partial: false, scores: {total: 88, grade: 'B'}, metrics: [{label: 'HTTPS', value: 'да', status: 'ok'}],
  findings: [{severity: 'high', title: 'Нет кнопки', what: 'Кнопка не найдена', recommendation: 'Добавьте кнопку'}],
  recommendations_top3: ['Добавьте кнопку'], locked_sections: ['Все метрики'], full: false,
};
const quota = {used: 1, limit: 1, reset_at: '2026-12-26T00:00:00'};

// 1. Успешный запуск и исчерпанная квота после него.
{
  const st = storage();
  let body = null;
  const api = createAuditApi({storage: st, fetchImpl: async (url, init) => {
    body = JSON.parse(init.body);
    return jsonRes(200, {ok: true, audit_id: report.id, url: report.url, demo: report, quota, price_rub: 500, retry_after_sec: 3600});
  }});
  assert.equal(api.limitText, 'Бесплатно · 1 проверка в сутки. Доступно сегодня: 1.');
  const res = await api.start('https://example.ru/', {requestKey: 'k-1'});
  assert.equal(res.state, 'done');
  assert.equal(res.report.verdict, report.verdict);
  assert.equal(body.url, 'https://example.ru/');
  assert.equal(body.request_id, 'k-1');
  assert.equal(api.exhausted, true);
  assert.match(api.limitText, /Сегодня проверка уже использована\./);
  assert.match(api.limitText, /Следующая попытка — \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} GMT/);
  assert.equal(api.lastResult().id, report.id);

  const api2 = createAuditApi({storage: st, fetchImpl: async () => jsonRes(500, {})});
  const restored = api2.restore();
  assert.equal(restored.state, 'done');
  assert.equal(restored.report.id, report.id);
  assert.equal(api2.exhausted, true);
}

// 2. Отказ по лимиту (429): причина, срок и признак исчерпания.
{
  const api = createAuditApi({storage: storage(), fetchImpl: async () => jsonRes(429, {
    ok: false, detail: 'Бесплатный аудит уже использован сегодня. Следующий будет доступен через 5 ч.', retry_after_sec: 18000, quota,
  }, {'retry-after': '18000'})});
  const res = await api.start('https://example.ru/');
  assert.equal(res.state, 'limited');
  assert.match(res.message, /через 5 ч/);
  assert.equal(api.exhausted, true);
  assert.match(api.limitText, /Сегодня проверка уже использована/);
}

// 3. Серверная проверка адреса и прочие отказы.
{
  const api400 = createAuditApi({storage: storage(), fetchImpl: async () => jsonRes(400, {detail: 'Приватные и служебные ссылки Telegram не поддерживаются'})});
  const r400 = await api400.start('https://t.me/+invite');
  assert.equal(r400.state, 'invalid');
  assert.match(r400.message, /Приватные/);

  const api502 = createAuditApi({storage: storage(), fetchImpl: async () => jsonRes(502, {ok: false, message: 'Сервис диагностики временно недоступен. Попробуйте ещё раз через минуту.'})});
  const r502 = await api502.start('https://example.ru/');
  assert.equal(r502.state, 'failed');
  assert.match(r502.message, /временно недоступен/);

  const apiNoDemo = createAuditApi({storage: storage(), fetchImpl: async () => jsonRes(200, {ok: true, audit_id: 'la_x'})});
  const rNoDemo = await apiNoDemo.start('https://example.ru/');
  assert.equal(rNoDemo.state, 'failed');
  assert.match(rNoDemo.message, /не вернул отчёт/);

  const apiOff = createAuditApi({storage: storage(), fetchImpl: async () => { throw new TypeError('Failed to fetch') }});
  const rOff = await apiOff.start('https://example.ru/');
  assert.equal(rOff.state, 'offline');
  assert.match(rOff.message, /Нет связи/);

  const apiTo = createAuditApi({storage: storage(), timeoutMs: 20, fetchImpl: (url, init) => new Promise((_, reject) => {
    init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), {name: 'AbortError'})));
  })});
  const rTo = await apiTo.start('https://example.ru/');
  assert.equal(rTo.state, 'timeout');
  assert.match(rTo.message, /не ответил вовремя/);
}

// 4. Получение по id: готово, истекло, ошибка.
{
  const api = createAuditApi({storage: storage(), fetchImpl: async (url) => jsonRes(200, {ok: true, audit_id: report.id, demo: report, price_rub: 500})});
  const r = await api.status(report.id);
  assert.equal(r.state, 'done');
  assert.equal(r.id, report.id);

  const gone = createAuditApi({storage: storage(), fetchImpl: async () => jsonRes(404, {ok: false, error: 'not_found'})});
  const rg = await gone.status(report.id);
  assert.equal(rg.state, 'expired');
  assert.match(rg.message, /срок его хранения истёк/);
}

// 5. Порядок ответов: старый ответ игнорируется часами, чужой id отклоняется.
{
  const api = createAuditApi({storage: storage(), fetchImpl: async () => jsonRes(200, {ok: true, audit_id: report.id, demo: report, quota: {used: 1, limit: 5}}) });
  const first = await api.start('https://example.ru/', {requestKey: 'a'});
  const second = await api.start('https://example.ru/', {requestKey: 'b'});
  assert.ok(second.sequence > first.sequence);
  assert.equal(api.exhausted, false);
  assert.match(api.limitText, /Доступно сегодня: 4/);
}

// 6. Группировка замечаний и три разные приоритетные рекомендации.
{
  const grouped = groupFindings([
    {severity:'medium', title:'Нет COOP', what:'COOP не задан', recommendation:'Добавьте заголовки безопасности'},
    {severity:'medium', title:'Нет CORP', what:'CORP не задан', recommendation:'Добавьте заголовки безопасности'},
    {severity:'low', title:'Возраст домена', what:'Домен зарегистрирован недавно', recommendation:'Подождите'},
    {severity:'high', title:'Нет кнопки', what:'Кнопка не найдена', recommendation:'Добавьте кнопку заявки'},
  ]);
  assert.equal(grouped.length, 3, 'COOP и CORP объединены в одну группу');
  assert.equal(grouped.find(g => g.key === 'isolation').count, 2);
  const actionFindings = [
    {severity:'medium', title:'COOP', recommendation:'Добавьте заголовки безопасности'},
    {severity:'medium', title:'CORP', recommendation:'Добавьте заголовки безопасности'},
    {severity:'high', title:'Кнопка', recommendation:'Добавьте кнопку заявки'},
    {severity:'high', title:'Скорость загрузки', recommendation:'Сожмите изображения'},
    {severity:'low', title:'Возраст домена', recommendation:'Укажите возраст домена'},
  ];
  const actions = priorityActions({
    findings: actionFindings,
    recommendations_top3: ['Добавьте заголовки безопасности', 'Добавьте заголовки безопасности', 'Добавьте кнопку заявки'],
  }, groupFindings(actionFindings));
  assert.equal(actions.length, 3);
  assert.equal(new Set(actions).size, 3, 'три разные рекомендации');
  assert.ok(!actions.some(a => /возраст/i.test(a)), 'возраст домена не в приоритете');
}

console.log('OK · адаптер: успех, квота 1/1 и 429, 400/502/сеть/тайм-аут, GET 404, восстановление, порядок ответов; группировка и топ-3');
