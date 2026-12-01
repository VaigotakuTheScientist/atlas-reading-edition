(() => {
  const storageKey = 'atlas-reader-preferences';
  const defaults = { theme: 'dark', size: '21', width: '660' };
  const minimumWidth = 560;
  const fullWidth = 1500;
  const widthStep = 20;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey)) ?? {};
      const width = Number(saved.width);
      const hasValidWidth = width >= minimumWidth && width <= fullWidth && (width - minimumWidth) % widthStep === 0;
      return {
        theme: ['dark', 'light', 'system'].includes(saved.theme) ? saved.theme : defaults.theme,
        size: Number.isInteger(Number(saved.size)) && Number(saved.size) >= 17 && Number(saved.size) <= 28
          ? String(saved.size) : defaults.size,
        width: hasValidWidth ? String(width) : defaults.width,
      };
    } catch {
      return { ...defaults };
    }
  }

  let preferences = load();
  const system = matchMedia('(prefers-color-scheme: dark)');

  function apply(doc) {
    const root = doc.documentElement;
    root.dataset.theme = preferences.theme === 'system' ? (system.matches ? 'dark' : 'light') : preferences.theme;
    root.style.setProperty('--reading-size', `${preferences.size / 16}rem`);
    const width = Number(preferences.width);
    root.style.setProperty('--reading-width', width === fullWidth ? '100%' : `${width / 16}rem`);
  }

  function formatRange(key) {
    return key === 'width' && Number(preferences.width) === fullWidth
      ? 'Full width'
      : `${preferences[key]} px`;
  }

  function syncControls() {
    for (const control of document.querySelectorAll('[data-reading-setting]')) {
      const key = control.dataset.readingSetting;
      control.value = preferences[key];
      if (control.type === 'range') control.setAttribute('aria-valuetext', formatRange(key));
    }
    for (const output of document.querySelectorAll('[data-reading-output]')) {
      output.value = formatRange(output.dataset.readingOutput);
    }
  }

  apply(document);
  if (document.documentElement.dataset.readingInitialized) return;
  document.documentElement.dataset.readingInitialized = 'true';

  document.addEventListener('DOMContentLoaded', syncControls);
  document.addEventListener('astro:before-swap', ({ newDocument }) => {
    apply(newDocument);
    newDocument.documentElement.dataset.readingInitialized = 'true';
  });
  document.addEventListener('astro:page-load', syncControls);
  document.addEventListener('input', ({ target }) => {
    const key = target.dataset?.readingSetting;
    if (!Object.hasOwn(defaults, key)) return;
    preferences[key] = target.value;
    apply(document);
    syncControls();
    try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch {}
  });
  system.addEventListener('change', () => apply(document));
  addEventListener('storage', ({ key }) => {
    if (key !== storageKey && key !== null) return;
    preferences = load();
    apply(document);
    syncControls();
  });
})();
