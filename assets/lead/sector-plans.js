/* Commercial examples, not customer case studies. Price and limits come from DyCatalog. */
(() => {
  const profiles = {
    general: ['04', 'interfaces', 'Обращения', 'Заявки и ответственные'],
    services: ['04', 'interfaces', 'Запись клиентов', 'Записи и напоминания'],
    retail: ['01', 'crm', 'Заявки покупателей', 'Заказы и повторные обращения'],
    construction: ['03', 'automation', 'Сметы и акты КС-2 / КС-3', 'Объекты, документы и ответственные'],
    production: ['06', 'automation', 'Заявки на закупку', 'Поставщики и согласования'],
    logistics: ['01', 'crm', 'Заявки на перевозку', 'Рейсы и статусы заявок'],
    other: ['02', 'interfaces', 'Выбранный рабочий процесс', 'Заявки и этапы работы']
  };
  const reasons = {
    general: 'Для команды продаж',
    services: 'Для записи и напоминаний',
    retail: 'Для заказов и повторных продаж',
    construction: 'Для смет, актов и объектов',
    production: 'Для заявок и поставщиков',
    logistics: 'Для рейсов и статусов',
    other: 'Для команды и отчётов'
  };
  function profile(key) { return Object.hasOwn(profiles, key) ? profiles[key] : profiles.general; }
  function reason(key) { return Object.hasOwn(reasons, key) ? reasons[key] : reasons.general; }
  function description(key, pkg) {
    const [, , basic, team] = profile(key);
    return ({start: basic + ': один рабочий интерфейс и уведомления.',
      business: team + ': CRM, напоминания и отчёт по статусам.',
      turnkey: team + ': CRM, интеграции и ИИ-помощник по согласованному сценарию.'})[pkg];
  }
  window.DySectorPlans = {profile, description, reason};
})();
