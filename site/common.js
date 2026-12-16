(function () {
  const copy = (key, fallback) => key.split('.').reduce((value, part) => value?.[part], window.redSchoolContent?.ui) ?? fallback;
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? copy('menu.close', 'Закрыть меню') : copy('menu.open', 'Открыть меню'));
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }
  const panel = document.getElementById('model-section');
  if (!panel) return;
  const expand = document.getElementById('expand-model');
  const fullscreen = document.getElementById('fullscreen-model');
  const close = document.getElementById('close-model');
  const model = document.getElementById('school-model');
  function isFullscreen() { return document.fullscreenElement === panel; }
  function sync() {
    const opened = panel.classList.contains('expanded') || isFullscreen();
    document.body.classList.toggle('dialog-open', opened);
    expand?.setAttribute('aria-label', opened ? copy('model.collapseAria', 'Свернуть 3D-просмотрщик') : copy('model.expandAria', 'Развернуть 3D-просмотрщик'));
    if (expand) expand.querySelector('.tool-label').textContent = opened ? copy('model.collapseLabel', 'Свернуть') : copy('model.expandLabel', 'Развернуть');
    if (fullscreen) fullscreen.setAttribute('aria-label', isFullscreen() ? copy('model.exitFullscreenAria', 'Выйти из полноэкранного режима') : copy('model.fullscreenAria', 'Включить полноэкранный режим'));
  }
  function exitView() {
    panel.classList.remove('expanded');
    if (isFullscreen() && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    sync();
  }
  expand?.addEventListener('click', () => {
    if (isFullscreen()) { exitView(); return; }
    panel.classList.toggle('expanded');
    sync();
  });
  fullscreen?.addEventListener('click', async () => {
    if (isFullscreen()) { await document.exitFullscreen().catch(() => {}); sync(); return; }
    if (panel.requestFullscreen) {
      try { await panel.requestFullscreen(); sync(); return; } catch (_) { /* На iOS используем развёрнутый режим */ }
    }
    panel.classList.add('expanded');
    sync();
  });
  close?.addEventListener('click', exitView);
  window.addEventListener('redschool:content-ready', sync);
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('expanded')) exitView(); });
  const frame = document.getElementById('school-scene');
  const poster = model.querySelector('.model-poster');
  const progress = model.querySelector('.model-progress');
  const bar = progress.querySelector('.model-progress-bar');
  const status = document.getElementById('model-status');
  let loading = false, ready = false, timer;
  function fail(message) {
    clearTimeout(timer); loading = false; ready = false;
    frame.hidden = true; frame.removeAttribute('src');
    poster.hidden = false; poster.disabled = false; progress.hidden = true;
    poster.querySelector('strong').textContent = 'Попробовать снова';
    status.textContent = message; status.hidden = false; status.classList.add('is-error');
  }
  poster.addEventListener('click', () => {
    if (loading || ready) return;
    loading = true; poster.disabled = true; progress.hidden = false; bar.style.width = '5%';
    status.classList.remove('is-error'); status.hidden = false; status.textContent = 'Загрузка реконструкции…';
    frame.src = './red-school-viewer/location.html?embed=1';
    frame.hidden = false;
    timer = setTimeout(() => fail('Не удалось загрузить сцену. Проверьте соединение и попробуйте снова.'), 90000);
  });
  window.addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    const d = e.data;
    if (d?.type === 'school:escape' && panel.classList.contains('expanded')) exitView();
    if (!loading) return;
    if (d?.type === 'school:progress') bar.style.width = `${Math.max(5, Math.min(95, d.value * 100))}%`;
    if (d?.type === 'school:error') fail('Не удалось загрузить 3D-сцену. Попробуйте снова.');
    if (d?.type === 'school:ready') {
      clearTimeout(timer); loading = false; ready = true;
      poster.hidden = true; progress.hidden = true; status.hidden = true;
    }
  });
})();
