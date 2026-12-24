/* Adresse der Ansicht, normal im Hash der Seite. In eingebetteten Vorschauen (iframe mit srcdoc, App-Ansicht) zeigen #-Links auf die
   umgebende Seite, und das Absenden von Formularen ist oft gesperrt. Dort übernimmt dieses Modul beides selbst. */
const ohneAdresse = location.protocol === 'about:'; let ort = '';
export const adresse = () => (ohneAdresse ? ort : location.hash);
export function gehe(h, ersetzen) {
  if (!ohneAdresse) { if (ersetzen) location.replace(h); else location.hash = h; } else if (h !== ort) { ort = h; dispatchEvent(new Event('hashchange')); }
}
if (ohneAdresse) document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#/"]'); if (a) { e.preventDefault(); gehe(a.getAttribute('href')); } });
if (ohneAdresse || self !== top) document.addEventListener('click', (e) => {
  const k = e.target.closest('button'), f = k?.form; if (!f || k.type !== 'submit') return;
  e.preventDefault(); if (f.noValidate || f.reportValidity()) f.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: k }));
});
