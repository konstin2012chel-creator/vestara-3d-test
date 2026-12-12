// Регрессионный тест: renderLog не должен пропускать HTML из ответа ИИ.
// Запуск: node tests/renderlog-xss.test.js
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const i = s.indexOf('function renderLog(entry){'), j = s.indexOf('function ensureIntelReports');
if (i < 0 || j < 0) { console.error('FAIL: renderLog не найден'); process.exit(2); }
const escapeHtml = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeImgUrl = () => '';
const renderLog = new Function('escapeHtml', 'safeImgUrl', s.slice(i, j) + '; return renderLog;')(escapeHtml, safeImgUrl);
let fail = 0;
const t = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fail++; };
const a = renderLog({type:'narrative', date:'1914', narrative:'x', changes:{'<img src=x onerror=alert(1)>':-5, treasury:'<b>2</b>', stability:3}});
t('narrative: ключ changes экранирован', !a.includes('<img src=x'));
t('narrative: нечисловое значение отброшено', !a.includes('<b>2</b>'));
t('narrative: валидное значение выводится', a.includes('stability: +3'));
const b = renderLog({type:'crisis', date:'1914', title:'t', text:'t', effects:{'<script>x</script>':-2, stability:-1}});
t('crisis: ключ effects экранирован', !b.includes('<script>'));
t('crisis: валидное значение выводится', b.includes('stability: -1'));
process.exit(fail ? 1 : 0);
