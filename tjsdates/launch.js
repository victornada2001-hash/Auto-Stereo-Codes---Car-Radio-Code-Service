// Keep the startup screen actionable if a bundle or connection stalls.
(() => {
  const form = document.getElementById('authForm');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    if (typeof submitAuth === 'function') void submitAuth();
  });
  document.getElementById('startupRetry')?.addEventListener('click', () => location.reload());
  setTimeout(() => {
    const gate = document.getElementById('startupGate');
    if (!gate || gate.getAttribute('aria-hidden') === 'true') return;
    document.getElementById('startupNote').textContent = 'No se pudo terminar de cargar. Revisa tu conexión y vuelve a intentar.';
    gate.querySelector('.startupheart')?.classList.add('launch-stopped');
    document.getElementById('startupRetry')?.classList.remove('hidden');
  }, 12000);
})();
