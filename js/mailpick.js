// Mail chooser: a mailto link opens whatever mail app the visitor's computer is set to (often Outlook).
// Instead, clicking an email link offers Gmail, Outlook, the visitor's own mail app, or copying the address.
(() => {
  const L = {
    ko: { title: '어떤 메일로 보낼까요?', gmail: 'Gmail로 보내기', outlook: 'Outlook으로 보내기', app: '기본 메일 앱', copy: '주소 복사', copied: '복사했어요 ✓', close: '닫기' },
    en: { title: 'Send with…', gmail: 'Gmail', outlook: 'Outlook', app: 'Default mail app', copy: 'Copy address', copied: 'Copied ✓', close: 'Close' },
    ja: { title: 'どのメールで送りますか?', gmail: 'Gmailで送る', outlook: 'Outlookで送る', app: '標準のメールアプリ', copy: 'アドレスをコピー', copied: 'コピーしました ✓', close: '閉じる' }
  };
  const lang = (document.documentElement.lang || 'ko').slice(0, 2);
  const t = L[lang] || L.en;
  const css = `
  .mp-back{position:fixed;inset:0;z-index:200;background:rgba(20,18,19,.45);display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .2s}
  .mp-back.on{opacity:1}
  .mp{background:#F4F0EA;color:#141213;width:min(360px,100%);padding:26px 24px 20px;box-shadow:0 18px 50px rgba(0,0,0,.25);font:inherit}
  .mp h3{margin:0 0 4px;font-weight:400;font-size:1.15rem;letter-spacing:-.01em}
  .mp .to{margin:0 0 18px;font-size:.9rem;color:#4a4344;word-break:break-all}
  .mp a,.mp button{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:13px 14px;margin:0 0 8px;border:1px solid rgba(20,18,19,.16);background:#fff;color:#141213;font:inherit;font-size:.98rem;text-decoration:none;cursor:pointer;text-align:left}
  .mp a:hover,.mp button:hover,.mp a:focus-visible,.mp button:focus-visible{border-color:#7E1A28;color:#7E1A28;outline:none}
  .mp .dot{width:10px;height:10px;border-radius:50%;flex:none}
  .mp .x{justify-content:center;border:0;background:none;color:#4a4344;margin:6px 0 0;font-size:.9rem}`;
  let back = null, last = null;
  const close = () => { if(!back) return; back.classList.remove('on'); const b = back; back = null; setTimeout(() => b.remove(), 200); if(last) last.focus(); };
  const open = (addr, subject, opener) => {
    if(!document.getElementById('mp-css')){ const s = document.createElement('style'); s.id = 'mp-css'; s.textContent = css; document.head.appendChild(s); }
    last = opener;
    const enc = encodeURIComponent, su = subject ? '&su=' + enc(subject) : '', sb = subject ? '&subject=' + enc(subject) : '';
    back = document.createElement('div');
    back.className = 'mp-back';
    back.innerHTML = `<div class="mp" role="dialog" aria-modal="true" aria-labelledby="mp-h">
      <h3 id="mp-h">${t.title}</h3><p class="to">${addr}</p>
      <a href="https://mail.google.com/mail/?view=cm&fs=1&to=${enc(addr)}${su}" target="_blank" rel="noopener"><span class="dot" style="background:#EA4335"></span>${t.gmail}</a>
      <a href="https://outlook.office.com/mail/deeplink/compose?to=${enc(addr)}${sb}" target="_blank" rel="noopener"><span class="dot" style="background:#0F6CBD"></span>${t.outlook}</a>
      <a href="mailto:${addr}${subject ? '?subject=' + enc(subject) : ''}"><span class="dot" style="background:#7E1A28"></span>${t.app}</a>
      <button type="button" class="cp"><span class="dot" style="background:#D9D2C7"></span><span>${t.copy}</span></button>
      <button type="button" class="x">${t.close}</button></div>`;
    document.body.appendChild(back);
    requestAnimationFrame(() => back && back.classList.add('on'));
    back.addEventListener('click', e => { if(e.target === back || e.target.closest('.x')) close(); else if(e.target.closest('.mp a')) setTimeout(close, 50); });
    back.querySelector('.cp').addEventListener('click', async e => {
      const label = e.currentTarget.lastElementChild;
      try { await navigator.clipboard.writeText(addr); } catch(err){ const i = document.createElement('input'); i.value = addr; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); }
      label.textContent = t.copied;
    });
    back.querySelector('.mp a').focus();
  };
  document.addEventListener('keydown', e => { if(e.key === 'Escape') close(); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="mailto:"]');
    if(!a || a.closest('.mp') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const raw = a.getAttribute('href').slice(7), [addr, q] = raw.split('?');
    const subject = q ? new URLSearchParams(q).get('subject') : '';
    open(decodeURIComponent(addr), subject, a);
  });
})();
