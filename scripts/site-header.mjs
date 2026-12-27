// Общий статический фрагмент витрины. На клиенте ссылки не генерируются.
export const headerAssets = `<link rel="stylesheet" href="/assets/design/site-header.css">
<script defer src="/assets/design/site-header.js"></script>`;

const sections = [
  ['/showcase/', 'Решения'], ['/portfolio/', 'Кейсы'], ['/try/', 'Демо'],
  ['/tools/', 'Инструменты'], ['/#prices', 'Цены'], ['/blog/', 'Блог']
];

export function siteHeader(path, lead = '/contacts/#lead') {
  const section = path.startsWith('/uslugi/') || path === '/ai/' ? '/showcase/' :
    path.startsWith('/demo/') ? '/try/' : path;
  const current = href => path === href ? ' aria-current="page"' :
    href !== '/' && section.startsWith(href) ? ' aria-current="location"' : '';
  const track = label => `data-event="${label === 'Демо' ? 'demo_open' : 'cta_click'}" data-label="${label}"`;
  return `<header class="site-head">
 <div class="site-bar">
  <a class="site-logo" href="/" aria-label="Дерябин, на главную" ${track('ДЕРЯБИН')}${current('/')}>ДЕРЯБИН</a>
  <nav id="site-sections" aria-label="Разделы сайта">
${sections.map(([href, label]) => `   <a href="${href}" ${track(label)}${current(href)}>${label}</a>`).join('\n')}
  </nav>
  <a class="site-cta" href="${lead}" ${track('Обсудить задачу')}>Обсудить задачу</a>
  <a class="site-contact" href="/contacts/" aria-label="Контакты Вячеслава Дерябина" ${track('Контакты')}${current('/contacts/')}>
   <img src="/assets/portrait-20261219-160.webp" width="36" height="36" alt=""><span>Контакты</span>
  </a>
  <button type="button" class="site-toggle" aria-controls="site-sections" aria-expanded="false" aria-label="Открыть меню" hidden>
   <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/><path d="M5 5l14 14M19 5L5 19"/></svg>
  </button>
 </div>
</header>`;
}
