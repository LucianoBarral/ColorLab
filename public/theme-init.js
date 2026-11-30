// Aplica o tema salvo antes da primeira pintura (evita "piscar"). Arquivo externo para respeitar a CSP.
try {
  var t = localStorage.getItem('colorlab-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) { /* armazenamento indisponível: segue o tema do sistema */ }
