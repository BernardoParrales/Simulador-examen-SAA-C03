/* Preferencia visual independiente del progreso de estudio. Se aplica antes del CSS. */
(function () {
  'use strict';
  const key = 'saa-c03:appearance:v1';
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const choices = ['light', 'dark', 'system'];
  let preference = 'system';
  try { const saved = localStorage.getItem(key); if (choices.includes(saved)) preference = saved; } catch { /* La apariencia sigue disponible sin almacenamiento. */ }
  function apply() {
    const theme = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.themePreference = preference;
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101010' : '#faf9f7');
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === preference)));
  }
  apply();
  media.addEventListener('change', () => { if (preference === 'system') apply(); });
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.addEventListener('click', () => {
      preference = button.dataset.themeChoice;
      let persisted = true;
      try { localStorage.setItem(key, preference); } catch { persisted = false; }
      apply();
      document.getElementById('theme-announcement').textContent = ({light:'Modo claro activado.',dark:'Modo oscuro activado.',system:'Se sigue el tema del sistema.'})[preference] + (persisted ? '' : ' La preferencia se aplica solo en esta ventana.');
    }));
  });
})();
