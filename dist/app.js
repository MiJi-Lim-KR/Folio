'use strict';
const $ = id => document.getElementById(id);
let pages = [], index = 0, mode = 'carousel', scale = 1, isDemo = true, showThumbs = true, toastTimer, db, localTitle = '내 교재';
let effectEnabled = !matchMedia('(prefers-reduced-motion: reduce)').matches;
try { const saved = localStorage.getItem('folio-page-effect'); if (saved !== null) effectEnabled = saved === 'on' } catch { }
let gesture = null;
const paperTurn = new PaperTurn($('paper'), n => pages[n], n => go(n));
function canTurn(dir) { return dir > 0 ? index + 2 < pages.length : index > 0 }
function turnTarget(dir) { return Math.max(0, Math.floor(Math.min(pages.length - 1, index + 2 * dir) / 2) * 2) }
function beginTurn(dir, corner = .5) { return canTurn(dir) && paperTurn.begin({ from: index, to: turnTarget(dir), dir, corner, animation: effectEnabled }) }
function updateEffect() { const btn = $('turn-effect'); btn.hidden = mode !== 'ebook'; btn.setAttribute('aria-checked', String(effectEnabled)); $('effect-state').textContent = effectEnabled ? 'ON' : 'OFF'; btn.title = effectEnabled ? '책장 효과 끄기' : '책장 효과 켜기' }
function setEffect() { paperTurn.cancel(); gesture = null; effectEnabled = !effectEnabled; updateEffect(); try { localStorage.setItem('folio-page-effect', effectEnabled ? 'on' : 'off') } catch { } }
$('turn-effect').onclick = setEffect;
const embedMode = new URLSearchParams(location.search).get('embed') === '1';
if (embedMode) { document.body.classList.add('embed'); const b = document.createElement('button'); b.id = 'embed-upload'; b.className = 'quiet'; b.textContent = '＋'; b.title = '이미지 추가'; b.setAttribute('aria-label', '이미지 추가'); b.onclick = () => $('files').click(); $('bookname').parentElement.append(b) }
const lessons = [
  { n: '01', title: 'Git의 기본 개념', en: 'VERSION CONTROL SYSTEM', intro: '코드의 모든 변경 이력을 기록하고, 원하는 시점으로 돌아갈 수 있는 도구입니다.', nodes: ['Working Tree', 'Staging Area', 'Repository'], labels: ['작업 디렉터리', '스테이징 영역', '저장소'], cmd: ['git add', 'git commit'], note: 'Git은 로컬 저장소를 중심으로 변경 이력을 관리하는 분산 버전 관리 시스템입니다.' },
  { n: '02', title: '파일의 상태', en: 'FILE LIFECYCLE', intro: 'Git이 추적하는 파일은 작업의 진행 상태에 따라 구분됩니다.', nodes: ['Modified', 'Staged', 'Committed'], labels: ['파일 수정', '커밋 준비', '기록 완료'], cmd: ['git add', 'git commit'], note: 'git status 명령으로 현재 파일들의 상태를 확인할 수 있습니다.' },
  { n: '03', title: '커밋과 기록', en: 'COMMIT HISTORY', intro: '커밋은 특정 시점의 프로젝트 상태와 변경 정보를 기록합니다.', nodes: ['Initial', 'Update', 'Fix'], labels: ['첫 커밋', '기능 추가', '버그 수정'], cmd: ['commit', 'commit'], note: 'git log 명령은 커밋 이력을 보여줍니다. 의미 있는 메시지를 작성하세요.' },
  { n: '04', title: '브랜치의 이해', en: 'BRANCH & MERGE', intro: '브랜치는 독립적인 작업 흐름을 만들어 병렬 작업을 가능하게 합니다.', nodes: ['main', 'feature', 'merge'], labels: ['기본 브랜치', '기능 개발', '변경 병합'], cmd: ['branch', 'merge'], note: 'git switch -c feature 명령으로 새로운 브랜치를 생성하고 이동할 수 있습니다.' },
  { n: '05', title: '원격 저장소', en: 'REMOTE REPOSITORY', intro: '로컬에서 관리한 작업 결과를 원격 저장소와 공유할 수 있습니다.', nodes: ['Local', 'Remote', 'Team'], labels: ['내 컴퓨터', '공유 저장소', '협업자'], cmd: ['git push', 'git pull'], note: 'git fetch는 원격 변경을 가져오며 git pull은 가져온 변경을 통합합니다.' },
  { n: '06', title: '기본 명령어', en: 'COMMAND REFERENCE', intro: '자주 사용하는 기본 명령어를 확인하고 직접 실습해 보세요.', nodes: ['git status', 'git log', 'git diff'], labels: ['상태 확인', '이력 확인', '차이 확인'], cmd: ['inspect', 'inspect'], note: '명령어를 실행하기 전에 현재 작업 디렉터리와 브랜치를 확인하는 습관을 들이세요.' }
];
function makeSample(l) {
  const c = document.createElement('canvas'); c.width = 1440; c.height = 960; const ctx = c.getContext('2d');
  const text = (s, x, y, size = 26, color = '#263546', weight = '400', align = 'left') => { ctx.font = weight + ' ' + size + 'px "Malgun Gothic", Arial, sans-serif'; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y) };
  const rect = (x, y, w, h, color, r = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill() };
  const line = (x, y, x2, y2, color = '#ccd3d9', w = 2) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke() };
  rect(0, 0, 1440, 960, '#f9faf8'); rect(0, 0, 1440, 16, '#426651'); text('FOLIO / LEARNING NOTES', 80, 75, 19, '#657d6e', '700'); text('GIT FUNDAMENTALS', 1360, 75, 19, '#75827b', '600', 'right'); line(80, 104, 1360, 104);
  text('CHAPTER ' + l.n, 82, 169, 23, '#4c785d', '700'); text(l.title, 80, 260, 68, '#22342b', '700'); text(l.en, 83, 310, 24, '#708478', '600');
  text(l.intro, 83, 388, 30, '#46554d');
  rect(80, 435, 1280, 300, '#e8eee9', 14); text('핵심 구조', 116, 484, 24, '#41624e', '700');
  for (let i = 0; i < 3; i++) { const x = 120 + i * 440; rect(x, 520, 320, 142, '#ffffff', 12); rect(x, 520, 320, 7, i === 1 ? '#88a58f' : '#b4c9b8', 3); text(l.nodes[i], x + 160, 581, 30, '#263e30', '700', 'center'); text(l.labels[i], x + 160, 630, 25, '#6b7b70', '400', 'center'); if (i < 2) { let a = x + 329; line(a, 590, a + 102, 590, '#729480', 4); line(a + 91, 579, a + 102, 590, '#729480', 4); line(a + 91, 601, a + 102, 590, '#729480', 4); text(l.cmd[i], a + 50, 566, 19, '#526e5b', '600', 'center') } }
  text('KEY TAKEAWAY', 82, 800, 19, '#4c785d', '700'); text(l.note, 82, 846, 26, '#39483f'); line(80, 887, 1360, 887); text('가상 교재 · 개인 학습용 예시', 82, 927, 18, '#849187'); text(l.n + ' / 06', 1360, 927, 20, '#657d6e', '700', 'right');
  return { name: l.title, src: c.toDataURL('image/png'), w: 1440, h: 960 };
}
const demos = lessons.map(makeSample);
function notify(msg) { $('toast').textContent = msg; $('toast').style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').style.display = 'none', 3300) }
function tx(modeName = 'readonly') { return db.transaction('library', modeName).objectStore('library') }
function openDB() { return new Promise((resolve, reject) => { const req = indexedDB.open('folio-library-v1', 1); req.onupgradeneeded = () => req.result.createObjectStore('library'); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error) }) }
function getDB() { return new Promise((resolve, reject) => { const req = tx().get('current'); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error) }) }
function saveDB() { if (!db) return Promise.reject(Error('storage unavailable')); return new Promise((resolve, reject) => { const store = tx('readwrite'); if (isDemo) store.delete('current'); else store.put({ title: localTitle, files: pages.map(p => p.file) }, 'current'); store.transaction.oncomplete = resolve; store.transaction.onerror = () => reject(store.transaction.error); store.transaction.onabort = () => reject(store.transaction.error) }) }
function pageFromFile(file) { return new Promise((resolve, reject) => { const src = URL.createObjectURL(file), im = new Image(); im.onload = () => resolve({ name: file.name, src, w: im.naturalWidth, h: im.naturalHeight, file }); im.onerror = () => { URL.revokeObjectURL(src); reject(Error(file.name)) }; im.src = src }) }
function release() { paperTurn.cancel(); paperTurn.clearCache(); if (!isDemo) pages.forEach(p => URL.revokeObjectURL(p.src)) }
function setDemo() { release(); pages = demos; index = 0; isDemo = true; scale = 1; render(); buildThumbs() }
function indices() { return mode === 'ebook' && index + 1 < pages.length ? [index, index + 1] : [index] }
function layout() {
  const v = $('viewport'), i = indices(), availableW = Math.max(70, v.clientWidth - 10), availableH = Math.max(70, v.clientHeight - 10); if (!pages.length) return;
  const valid = i.map(n => pages[n]);
  if (mode === 'ebook' && valid.length === 1) valid.push(valid[0]);
  const baseH = Math.min(availableH, availableW / valid.reduce((a, p) => a + p.w / p.h, 0)); let imgs = $('paper').querySelectorAll(':scope > img, :scope > .empty-leaf');
  imgs.forEach((im, j) => { im.style.width = (baseH * valid[j].w / valid[j].h * scale) + 'px'; im.style.height = (baseH * scale) + 'px' }); $('paper').style.width = (baseH * valid.reduce((a, p) => a + p.w / p.h, 0) * scale) + 'px'; $('paper').style.setProperty('--seam', (baseH * valid[0].w / valid[0].h * scale) + 'px');
}
function corners(paper) {
  if (mode !== 'ebook') return;
  if (indices().length === 1) { const blank = document.createElement('div'); blank.className = 'empty-leaf'; blank.setAttribute('aria-hidden', 'true'); paper.append(blank) }
  for (const dir of [-1, 1]) { if (!canTurn(dir)) continue; const corner = document.createElement('button'); corner.className = 'page-corner ' + (dir < 0 ? 'prev-corner' : 'next-corner'); corner.dataset.dir = dir; corner.setAttribute('aria-label', dir < 0 ? '왼쪽 책장 넘기기' : '오른쪽 책장 넘기기'); corner.title = dir < 0 ? '이전 책장 — 클릭 또는 드래그' : '다음 책장 — 클릭 또는 드래그'; corner.onclick = e => { if (e.detail === 0) move(dir) }; paper.append(corner) }
  paperTurn.warm(pages.slice(Math.max(0, index - 2), Math.min(pages.length, index + 4)));
}
function render(direction = 0) {
  paperTurn.cancel(); gesture = null; updateEffect(); if (!pages.length) return; const i = indices(), paper = $('paper'); paper.className = 'paper' + (mode === 'ebook' ? ' book two' : '') + (scale > 1 ? ' zoomed' : '') + (direction && mode === 'carousel' ? ' slide' + (direction > 0 ? '-next' : '-prev') : ''); paper.replaceChildren(...i.map(n => { const im = new Image(); im.src = pages[n].src; im.alt = '페이지 ' + (n + 1) + ' — ' + pages[n].name; im.draggable = false; return im })); corners(paper); $('status').textContent = (i.length === 2 ? (index + 1) + '–' + (index + 2) : index + 1) + ' / ' + pages.length; $('chapter').textContent = isDemo ? 'CHAPTER ' + String(index + 1).padStart(2, '0') : 'PAGE ' + String(index + 1).padStart(2, '0'); $('page').value = index + 1; $('page').max = pages.length; $('total').textContent = pages.length; $('thcount').textContent = pages.length; $('prev').disabled = $('first').disabled = index === 0; $('next').disabled = $('last').disabled = index + i.length >= pages.length; $('zoom').textContent = Math.round(scale * 100) + '%'; $('minus').disabled = scale <= .5; $('plus').disabled = scale >= 3; $('progress').firstElementChild.style.width = ((index + i.length) / pages.length * 100) + '%'; $('carousel').setAttribute('aria-pressed', mode === 'carousel'); $('ebook').setAttribute('aria-pressed', mode === 'ebook'); $('bookname').textContent = isDemo ? 'Git & GitHub' : localTitle; $('sample').hidden = !isDemo; $('description').textContent = isDemo ? 'Git 기초 개념 · 가상 교재' : pages.length + '장의 이미지 · 브라우저 저장'; $('reset').hidden = isDemo; document.querySelectorAll('.thumb').forEach((el, n) => { el.classList.toggle('selected', i.includes(n)); el.setAttribute('aria-current', n === index ? 'page' : 'false') }); layout(); $('viewport').scrollTop = 0; $('viewport').scrollLeft = 0;
}
function buildThumbs() { const t = $('thumbs'); t.replaceChildren(); pages.forEach((p, n) => { const b = document.createElement('button'); b.className = 'thumb'; b.title = p.name; b.setAttribute('aria-label', (n + 1) + ' 페이지'); const im = new Image(); im.src = p.src; im.alt = ''; im.loading = 'lazy'; const label = document.createElement('span'); label.textContent = String(n + 1).padStart(2, '0'); b.append(im, label); b.onclick = () => go(n); t.append(b) }); render() }
function go(n) { const old = index; index = Math.max(0, Math.min(pages.length - 1, n)); if (mode === 'ebook') index = Math.floor(index / 2) * 2; render(Math.sign(index - old)); const item = $('thumbs').children[index]; if (item) { const t = $('thumbs'); if (item.offsetLeft < t.scrollLeft + t.offsetLeft || item.offsetLeft + item.offsetWidth > t.scrollLeft + t.offsetLeft + t.clientWidth) t.scrollLeft = item.offsetLeft - t.offsetLeft - 10 } }
function move(delta) {
  if ((delta > 0 && $('next').disabled) || (delta < 0 && $('prev').disabled) || paperTurn.active || gesture) return;
  if (mode === 'ebook' && effectEnabled && beginTurn(delta)) { paperTurn.settle(true); return }
  go(index + delta * (mode === 'ebook' ? 2 : 1))
}

function setMode(m) { if (m === mode) return; mode = m; go(index) }
function zoom(delta) { scale = Math.round(Math.max(.5, Math.min(3, scale + delta)) * 100) / 100; render() }
async function addFiles(files) { let valid = Array.from(files).filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); if (!valid.length) { notify('이미지 파일을 선택해 주세요.'); return } notify('이미지를 불러오는 중…'); const results = await Promise.allSettled(valid.map(pageFromFile)); let accepted = results.filter(r => r.status === 'fulfilled').map(r => r.value); if (!accepted.length) { notify('지원되는 이미지를 불러오지 못했습니다.'); return } let old = isDemo ? 0 : pages.length; if (isDemo) { pages = []; localTitle = '내 교재'; isDemo = false } pages.push(...accepted); index = old; buildThumbs(); go(old); try { await saveDB(); notify(accepted.length + '장 추가 · 이 브라우저에 저장됨' + (accepted.length < valid.length ? ' (일부 파일 제외)' : '')) } catch (e) { notify(accepted.length + '장 추가 · 저장 공간 제한으로 현재 세션에서만 열립니다.') } }
$('upload').onclick = () => $('files').click(); $('files').onchange = e => { addFiles(e.target.files); e.target.value = '' }; $('prev').onclick = () => move(-1); $('next').onclick = () => move(1); $('first').onclick = () => go(0); $('last').onclick = () => go(pages.length - 1); $('carousel').onclick = () => setMode('carousel'); $('ebook').onclick = () => setMode('ebook'); $('minus').onclick = () => zoom(-.25); $('plus').onclick = () => zoom(.25); $('zoom').onclick = () => { scale = 1; render() }; $('page').onchange = e => go(Number(e.target.value || 1) - 1); $('page').onkeydown = e => { if (e.key === 'Enter') { go(Number(e.currentTarget.value || 1) - 1); e.currentTarget.blur() } };
$('thumbtoggle').onclick = () => { showThumbs = !showThumbs; $('thumbpanel').hidden = !showThumbs; $('thumbtoggle').classList.toggle('on', showThumbs); requestAnimationFrame(layout) };
function applyTheme(light) { document.body.classList.toggle('light', light); $('theme').textContent = light ? '☾' : '☀'; $('theme').title = light ? '다크 모드' : '라이트 모드'; try { localStorage.setItem('folio-theme', light ? 'light' : 'dark') } catch { } }
$('theme').onclick = () => applyTheme(!document.body.classList.contains('light')); try { applyTheme(localStorage.getItem('folio-theme') === 'light') } catch { }
async function full() { if (document.fullscreenElement) { await document.exitFullscreen(); return } if ($('reader').classList.contains('full-fallback')) { $('reader').classList.remove('full-fallback'); layout(); return } try { await $('reader').requestFullscreen() } catch { $('reader').classList.add('full-fallback') } requestAnimationFrame(layout) }
$('full').onclick = full; document.addEventListener('fullscreenchange', () => requestAnimationFrame(layout)); document.addEventListener('keydown', e => { if (e.target.matches('input,textarea') && e.key !== 'Escape') return; if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1) } if (e.key === 'ArrowRight') { e.preventDefault(); move(1) } if (e.key.toLowerCase() === 'f') full(); if (e.key === 'Escape' && $('reader').classList.contains('full-fallback')) full() });
$('embed').onclick = async () => { const url = new URL(location.href); url.searchParams.set('embed', '1'); try { await navigator.clipboard.writeText(url.href); notify('임베드 링크 복사 완료 · 노션 /embed에 붙여넣기') } catch { window.prompt('노션에 삽입할 링크', url.href) } };
$('reset').onclick = async () => { if (!confirm('이 브라우저에 저장된 교재를 지우고 샘플 교재로 돌아갈까요?')) return; setDemo(); try { await saveDB(); notify('샘플 교재로 복원했습니다.') } catch { notify('샘플 교재를 표시했지만 저장 데이터 삭제를 확인하지 못했습니다.') } };
for (const ev of ['dragover', 'dragenter']) $('stage').addEventListener(ev, e => { e.preventDefault(); $('stage').classList.add('drag') }); for (const ev of ['dragleave', 'drop']) $('stage').addEventListener(ev, e => { e.preventDefault(); $('stage').classList.remove('drag'); if (ev === 'drop') addFiles(e.dataTransfer.files) });
let startX = 0; let touchActive = false; $('viewport').addEventListener('touchstart', e => { touchActive = mode === 'carousel' && scale === 1; startX = e.touches[0].clientX }, { passive: true }); $('viewport').addEventListener('touchend', e => { if (touchActive) { const diff = e.changedTouches[0].clientX - startX; if (Math.abs(diff) > 55) move(diff < 0 ? 1 : -1) } touchActive = false }, { passive: true });
// Grab a corner or the page itself; mobile swipes can start anywhere on the spread.
const bookPaper = $('paper');
bookPaper.addEventListener('pointerdown', e => {
  if (mode !== 'ebook' || e.button !== 0 || paperTurn.active || gesture) return;
  const corner = e.target.closest('.page-corner');
  if (scale > 1 && !corner) return; // keep panning available while zoomed
  const box = bookPaper.getBoundingClientRect(), seam = parseFloat(bookPaper.style.getPropertyValue('--seam')) || box.width / 2;
  const x = e.clientX - box.left, y = e.clientY - box.top;
  const dir = corner ? Number(corner.dataset.dir) : x < seam ? -1 : 1;
  gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, dir, locked: !!corner || e.pointerType === 'mouse', corner: Math.max(0, Math.min(1, y / box.height)), width: dir > 0 ? box.width - seam : seam, leftWidth: seam, rightWidth: box.width - seam, height: box.height, moved: false, t: 0 };
  bookPaper.setPointerCapture(e.pointerId);
  if (e.pointerType === 'mouse') e.preventDefault(); // keep native image drag/text selection out of the way
});
bookPaper.addEventListener('pointermove', e => {
  const g = gesture; if (!g || g.id !== e.pointerId) return;
  const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (!g.moved && Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
  if (!g.moved && !g.locked && Math.abs(dy) > Math.abs(dx) * 1.1) { gesture = null; if (bookPaper.hasPointerCapture(e.pointerId)) bookPaper.releasePointerCapture(e.pointerId); return }
  if (!g.moved) { if (!g.locked) { g.dir = dx < 0 ? 1 : -1; g.width = g.dir > 0 ? g.rightWidth : g.leftWidth } g.moved = true; if (effectEnabled && canTurn(g.dir)) beginTurn(g.dir, g.corner) }
  if (!canTurn(g.dir)) return;
  const distance = -g.dir * dx;
  // Horizontal movement drives a full 180° turn; vertical movement twists the free corner.
  g.t = Math.min(.99, Math.acos(Math.max(-1, Math.min(1, 1 - distance / Math.max(40, g.width)))) / Math.PI);
  if (paperTurn.active) paperTurn.draw(g.t, Math.max(-1, Math.min(1, (dy / g.height) + (g.corner - .5) * .6)));
});
function finishGesture(e, cancel = false) {
  const g = gesture; if (!g || g.id !== e.pointerId) return; gesture = null;
  if (bookPaper.hasPointerCapture(e.pointerId)) bookPaper.releasePointerCapture(e.pointerId);
  const dx = e.clientX - g.x, distance = -g.dir * dx;
  if (cancel) { if (paperTurn.active) paperTurn.settle(false); return }
  const commit = !g.moved || distance > Math.min(100, g.width * .24);
  if (paperTurn.active) { paperTurn.settle(commit); return }
  if (commit && canTurn(g.dir)) move(g.dir);
}
bookPaper.addEventListener('pointerup', e => finishGesture(e));
bookPaper.addEventListener('pointercancel', e => finishGesture(e, true));
bookPaper.addEventListener('lostpointercapture', e => { if (gesture?.id === e.pointerId) finishGesture(e, true) });

new ResizeObserver(layout).observe($('viewport')); setDemo(); (async () => { try { db = await openDB(); const saved = await getDB(); if (saved?.files?.length && isDemo) { const result = await Promise.allSettled(saved.files.map(pageFromFile)); const restored = result.filter(r => r.status === 'fulfilled').map(r => r.value); if (restored.length && isDemo) { pages = restored; localTitle = saved.title || '내 교재'; isDemo = false; index = 0; buildThumbs() } else restored.forEach(p => URL.revokeObjectURL(p.src)) } } catch { notify('브라우저 저장소 사용 불가 · 이미지는 세션 동안만 유지됩니다.') } })();
