'use strict';

/* ============================================================
   Медресе «АМИНА» — логика сайта
   ============================================================ */

const OWNER_PASSWORD = '999888777aisha';
const WA_NUMBER = '996555719819';

const LS = {
  OWNER:   'amina_owner',
  TEXTS:   'amina_texts',
  GALLERY: 'amina_gallery'
};

const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const isOwner   = () => localStorage.getItem(LS.OWNER) === '1';

/* ---------- Тост ---------- */
let toastTimer = null;
function showToast(msg, gold = false, ms = 6000) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('toast--gold', gold);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------- Шапка: тень при прокрутке ---------- */
const header = $('#header');
function onScrollHeader() {
  header.classList.toggle('scrolled', window.scrollY > 10);
}
window.addEventListener('scroll', onScrollHeader, { passive: true });
onScrollHeader();

/* ---------- Мобильное меню ---------- */
const navToggle = $('#navToggle');
const nav = $('#nav');
function setNav(open) {
  nav.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
}
navToggle.addEventListener('click', () => setNav(!nav.classList.contains('open')));
$$('.nav__link').forEach(link => link.addEventListener('click', () => setNav(false)));

/* ---------- Кнопка «Наверх» ---------- */
$('#btnToTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- Аккордеоны ---------- */
function openAcc(acc) {
  acc.classList.add('is-open');
  const head = $('.acc__head', acc);
  if (head) head.setAttribute('aria-expanded', 'true');
}
function closeAcc(acc) {
  acc.classList.remove('is-open');
  const head = $('.acc__head', acc);
  if (head) head.setAttribute('aria-expanded', 'false');
}
$$('.acc__head').forEach(head => {
  head.addEventListener('click', () => {
    const acc = head.closest('.acc');
    acc.classList.contains('is-open') ? closeAcc(acc) : openAcc(acc);
  });
});

/* Аккордеон, соответствующий якорю в адресной строке */
function openAccById(id) {
  const acc = document.getElementById(id);
  if (acc && acc.classList.contains('acc')) openAcc(acc);
}
$$('.nav a').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const id = link.getAttribute('href').slice(1);
    openAccById(id);
    const target = document.getElementById(id);
    if (target) {
      history.replaceState(null, '', '#' + id);
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 130);
    }
  });
});
if (location.hash) openAccById(location.hash.slice(1));

/* ============================================================
   ТЕКСТЫ (редактирование владельцем, localStorage)
   ============================================================ */
const editableEls = $$('[data-edit]');

function loadTexts() {
  let data = {};
  try { data = JSON.parse(localStorage.getItem(LS.TEXTS) || '{}'); } catch (e) { data = {}; }
  editableEls.forEach(el => {
    const saved = data[el.dataset.edit];
    if (saved && saved.trim()) el.innerHTML = saved;
  });
}

function collectTexts() {
  const data = {};
  editableEls.forEach(el => { data[el.dataset.edit] = el.innerHTML.trim(); });
  return data;
}
/* ============================================================
   ГАЛЕРЕЯ
   ============================================================ */
const GALLERY_KEYS = ['about', 'conditions', 'living', 'courses', 'books'];
const emptyGalleryStore = () => Object.fromEntries(GALLERY_KEYS.map(k => [k, []]));

let galleryStore = emptyGalleryStore();
try {
  const saved = JSON.parse(localStorage.getItem(LS.GALLERY) || 'null');
  if (saved && typeof saved === 'object') {
    GALLERY_KEYS.forEach(k => {
      if (Array.isArray(saved[k])) galleryStore[k] = saved[k];
    });
  }
} catch (e) { galleryStore = emptyGalleryStore(); }

const PH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 9.5v6M9.5 12h5"/></svg>';
const DEL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

function renderGallery(key) {
  const grid = document.querySelector(`[data-grid="${key}"]`);
  if (!grid) return;
  const items = galleryStore[key] || [];
  const file = document.querySelector(`[data-file="${key}"]`);
  grid.innerHTML = '';

  items.forEach((src, i) => {
    const item = document.createElement('div');
    item.className = 'gallery__item';
    const del = isOwner()
      ? `<button class="gallery__del" type="button" data-del="${i}" aria-label="Удалить фото">${DEL_ICON}</button>`
      : '';
    item.innerHTML = `${del}<img class="gallery__img" src="${src}" alt="Фотография, ${i + 1}" loading="lazy">`;
    grid.appendChild(item);
  });

  const slots = Math.max(0, 4 - items.length);
  for (let i = 0; i < slots; i++) {
    const ph = document.createElement('div');
    ph.className = 'gallery__item gallery__item--ph';
    ph.innerHTML = PH_ICON;
    ph.title = 'Место для фотографии';
    if (isOwner() && file) {
      ph.classList.add('is-clickable');
      ph.title = 'Добавить фото';
      ph.addEventListener('click', () => file.click());
    }
    grid.appendChild(ph);
  }
}

function renderAllGalleries() {
  GALLERY_KEYS.forEach(renderGallery);
}

/* Удаление фото — делегирование событий по каждой галерее */
document.querySelectorAll('[data-grid]').forEach(grid => {
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.gallery__del');
    if (!btn) return;
    const key = grid.dataset.grid;
    galleryStore[key].splice(Number(btn.dataset.del), 1);
    renderGallery(key);
    showToast('Фотография удалена. Нажмите «Сохранить изменения».', false, 4000);
  });
});

/* Добавление фото с уменьшением размера */
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 1400;
        let { width, height } = img;
        if (width > MAX) { height = Math.round(height * MAX / width); width = MAX; }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* Добавление фото в любую галерею */
document.querySelectorAll('[data-add-photo]').forEach(btn => {
  const key = btn.dataset.addPhoto;
  const file = document.querySelector(`[data-file="${key}"]`);
  if (!file) return;

  btn.addEventListener('click', () => file.click());

  file.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      for (const f of files) {
        const url = await fileToDataUrl(f);
        galleryStore[key].push(url);
      }
      e.target.value = '';
      renderGallery(key);
      showToast(files.length > 1
        ? 'Фотографии добавлены. Нажмите «Сохранить изменения».'
        : 'Фотография добавлена. Нажмите «Сохранить изменения».', false, 5000);
    } catch (err) {
      showToast('Не удалось загрузить изображение.', true, 4000);
    }
  });
});
/* ============================================================
   РЕЖИМ ВЛАДЕЛЬЦА
   ============================================================ */
const ownerBtn = $('#btnOwnerModal');
const ownerBar = $('#ownerBar');

function setOwnerUI() {
  const owner = isOwner();
  document.body.classList.toggle('owner', owner);
  ownerBtn.classList.toggle('is-active', owner);
  ownerBtn.title = owner ? 'Выйти из режима владельца' : 'Вход владельца';
  ownerBtn.setAttribute('aria-label', owner ? 'Выйти из режима владельца' : 'Вход владельца');
  editableEls.forEach(el => { el.contentEditable = owner ? 'true' : 'false'; });
  renderAllGalleries();
}

function enterOwner() {
  localStorage.setItem(LS.OWNER, '1');
  setOwnerUI();
}

function exitOwner() {
  if (!confirm('Выйти из режима владельца? Несохранённые изменения будут сброшены.')) return;
  localStorage.removeItem(LS.OWNER);
  loadTexts();
  galleryStore = emptyGalleryStore();
  try {
    const saved = JSON.parse(localStorage.getItem(LS.GALLERY) || 'null');
    if (saved && typeof saved === 'object') {
      GALLERY_KEYS.forEach(k => {
        if (Array.isArray(saved[k])) galleryStore[k] = saved[k];
      });
    }
  } catch (e) { /* noop */ }
  setOwnerUI();
}

/* Модальное окно входа */
const modal = $('#ownerModal');
const ownerForm = $('#ownerForm');
const ownerPassword = $('#ownerPassword');

function openModal() {
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => ownerPassword.focus(), 80);
}
function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = '';
  ownerForm.reset();
  modal.classList.remove('invalid');
}

ownerBtn.addEventListener('click', () => (isOwner() ? exitOwner() : openModal()));
$$('[data-close-modal]').forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.hidden) closeModal();
});
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

ownerForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (ownerPassword.value === OWNER_PASSWORD) {
    enterOwner();
    closeModal();
    showToast('Режим владельца включён. Отредактируйте тексты и нажмите «Сохранить изменения».', true, 6500);
  } else {
    modal.classList.add('invalid');
    ownerPassword.select();
  }
});

/* Сохранение / сброс */
$('#btnSave').addEventListener('click', () => {
  try {
    localStorage.setItem(LS.TEXTS, JSON.stringify(collectTexts()));
    localStorage.setItem(LS.GALLERY, JSON.stringify(galleryStore));
    showToast('Изменения сохранены. Тексты и фотографии обновлены.', true, 5000);
  } catch (err) {
    showToast('Ошибка сохранения: слишком много или слишком большие фотографии для браузера.', true, 7000);
  }
});

$('#btnReset').addEventListener('click', () => {
  if (!confirm('Восстановить исходные тексты и фотографии во всех разделах? Все изменения будут удалены.')) return;
  localStorage.removeItem(LS.TEXTS);
  localStorage.removeItem(LS.GALLERY);
  loadTexts();
  galleryStore = emptyGalleryStore();
  renderAllGalleries();
  showToast('Восстановлены исходные тексты и фотографии.', false, 5000);
});
/* ============================================================
   ЗАЯВКА НА ПОСТУПЛЕНИЕ (WhatsApp)
   ============================================================ */
$('#applyForm').addEventListener('submit', (e) => {
  e.preventDefault();

  const f = e.target;
  const val = (name) => (f.elements[name] ? f.elements[name].value.trim() : '');
  const phoneDigits = val('phone').replace(/\D/g, '');
  const ageNum = Number(val('age'));

  const checks = [
    { field: 'fullname', ok: !!(val('fullname')) },
    { field: 'age',      ok: /^\d+$/.test(val('age')) && ageNum >= 4 && ageNum <= 18 },
    { field: 'inn',      ok: /^\d{14}$/.test(val('inn')) },
    { field: 'phone',    ok: phoneDigits.length >= 9 && phoneDigits.length <= 13 },
    { field: 'address',  ok: !!(val('address')) }
  ];

  let valid = true;
  checks.forEach((c) => {
    const control = f.elements[c.field];
    const fieldWrap = control.closest('.field');
    fieldWrap.classList.toggle('invalid', !c.ok);
    if (!c.ok) valid = false;
  });

  const consent = f.elements.consent;
  const consentWrap = consent.closest('.consent');
  consentWrap.classList.toggle('invalid', !consent.checked);
  if (!consent.checked) valid = false;

  if (!valid) {
    const firstBad = $('#applyForm .field.invalid input, #applyForm .field.invalid textarea, #applyForm .consent.invalid input');
    if (firstBad) firstBad.focus();
    showToast('Проверьте форму: заполните обязательные поля.', true, 5000);
    return;
  }

  const lines = [
    'Ассаламу алейкум! Я отправляю заявку на поступление в медресе «АМИНА» (город Токмок).',
    '',
    'ФИО: ' + val('fullname'),
    'Возраст: ' + val('age'),
    'ИНН: ' + val('inn'),
    'Номер телефона: ' + val('phone'),
    'Место проживания / адрес: ' + val('address'),
    'Откуда узнал(а) о медресе: ' + (val('source') || 'не указано'),
    (val('comment') ? 'Комментарий: ' + val('comment') : ''),
    '',
    'Прошу рассмотреть мою заявку.'
  ].filter(Boolean);

  const text = lines.join('\n');
  const waUrl = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);

  window.open(waUrl, '_blank', 'noopener');

  showToast('WhatsApp открыт с готовой заявкой. Нажмите «Отправить» в WhatsApp, чтобы она поступила администрации.', true, 7000);
});

/* ============================================================
   ИНИЦИАЛИЗАЦИЯ
   ============================================================ */
loadTexts();
setOwnerUI();