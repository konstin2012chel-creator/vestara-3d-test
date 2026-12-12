// Регрессия аудита innerHTML (2026-12-03): статическая проверка, что места, найденные при аудите,
// не вернулись к сырой подстановке данных из ответа ИИ / сети / сохранения.
// Это проверка исходника, а не рендера: функции лежат в замыканиях index.html и без браузера не вызываются.
// Запуск: node tests/innerhtml-audit.test.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const por = fs.readFileSync(path.join(root, 'portraits.js'), 'utf8');
let fail = 0;
const has = (src, s) => src.includes(s);
const t = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fail++; };

// 1. Должно быть экранировано (новая форма присутствует)
t('новости (планшет): dateStr экранирован', has(html, '${escapeHtml(dateStr)}'));
t('экономика: h.date экранирован', has(html, "escapeHtml(String(h.date))"));
t('дипломатия игроков: id пира экранирован в value', has(html, "'<option value=\"'+esc(id)+'\">'"));
t('торговля: имя страны и data-tr экранированы', has(html, "data-tr=\"'+escapeHtml(n)+'\" data-d=\"-1\""));
t('командование: имена армий и командиров экранированы', has(html, 'escapeHtml(a.n)') && has(html, 'escapeHtml(c.n)'));
t('планы войны: target/note/geoText экранированы', has(html, 'escapeHtml(p.target)') && has(html, 'escapeHtml(p.geoText)'));
t('планы ИИ: цель и досье экранированы', has(html, "escapeHtml(p.t)") && has(html, "<span>'+escapeHtml(t)+'</span><span style="));
t('легенда союзов: названия стран экранированы', has(html, 'escapeHtml(nm(top[0],1))') && has(html, 'escapeHtml(nm(top[1],-1))'));
t('подсказки Leaflet: note/target экранированы', has(html, "escapeHtml(p.note||'Наступление на '+p.target)") && has(html, "escapeHtml(p.note||'Оборона: '+p.target)"));
t('подсказка влияния: имя страны экранировано', has(html, "bindTooltip(escapeHtml(n)+': '"));
t('портреты: ссылка источника только https', has(por, "/^https:\\/\\//.test(String(m.page||''))"));

// 2. Не должно остаться старых сырых форм
const bad = [
  ["<span>${dateStr}</span>", 'dateStr без экранирования'],
  ["'+h.date+'", 'h.date без экранирования'],
  ["<option value=\"'+id+'\">'", 'id пира без экранирования'],
  ["<span>'+n+' <small", 'имя страны (торговля) без экранирования'],
  ["data-tr=\"'+n+'\"", 'data-tr без экранирования'],
  ["<b>'+a.n+'</b>", 'имя армии без экранирования'],
  [">'+f+'</option>", 'фронт без экранирования'],
  ["' · '+p.target+'</b>", 'p.target без экранирования'],
  ["(p.note?p.note+'<br>'", 'p.note без экранирования'],
  ["bindTooltip('🗡 '+(p.note", 'tooltip наступления без экранирования'],
  ["bindTooltip('🛡 '+(p.note", 'tooltip обороны без экранирования'],
  ["bindTooltip(n+': '", 'tooltip влияния без экранирования'],
];
bad.forEach(([s, name]) => t('нет сырой формы: ' + name, !has(html, s)));

// 3. Все innerHTML-присваивания учтены в отчёте: число не должно незаметно расти
const cnt = (html.match(/innerHTML\s*=(?!=)|insertAdjacentHTML\(/g) || []).length;
const EXPECT = 104;
t('число innerHTML-присваиваний в index.html = ' + EXPECT + ' (сейчас ' + cnt + '); при росте — пересмотреть аудит', cnt === EXPECT);

// 4. Хост: дипломатические сообщения (сеть)
t('diplo:request: kind из белого списка, не себе', has(html, "['alliance','trade','transfer','ultimatum'].indexOf(kind)<0") && has(html, '||to===conn.peer)return;'));
t('diplo:request: лимит неотвеченных предложений', has(html, '_diploPending).length>=50'));
t('diplo:incoming / diplo:result хост от гостей не принимает', has(html, "if(!Net.isHost)receiveDiplo(data)") && has(html, "if(!Net.isHost)toast(String(data.text"));
process.exit(fail ? 1 : 0);
