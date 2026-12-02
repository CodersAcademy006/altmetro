// Light or dark: set before the page draws, so it does not flash dark first. A plain script (not a module), loaded from index.html.
// It is a file of its own because the site's CSP allows no inline scripts.
try { document.documentElement.dataset.theme = localStorage.getItem('metroluru.theme') === 'light' ? 'light' : 'dark'; } catch (e) { document.documentElement.dataset.theme = 'dark'; }
