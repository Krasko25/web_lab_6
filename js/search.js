import { readCookie, saveCookie, element } from './common.js';

const type = document.querySelector('main').dataset.page;
const isNews = type === 'news';
const cookieName = 'lab6_' + type;
const form = document.querySelector('#search-form');
const { query, sort } = form.elements;
const list = document.querySelector('#list');
const status = document.querySelector('#status');
const count = document.querySelector('#count');
const savedNote = document.querySelector('.saved-note');
const more = document.querySelector('#more');
const pagination = document.querySelector('#pagination');
const dialog = document.querySelector('dialog');
let results;
let searchRequest;
let articleRequest;
let timer;

async function request(params, signal) {
    const body = new FormData();
    body.set('type', type);
    for (const [key, value] of Object.entries(params)) {
        body.set(key, value);
    }
    const response = await fetch('ajax.php?type=' + type, { method: 'POST', body, signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
}

function newsCard(item) {
    const card = document.createElement('article');
    const button = element('button', 'Прочитать больше', 'action');
    button.type = 'button';
    button.addEventListener('click', () => openArticle(item));
    card.append(element('h2', item.title), element('p', item.summary), button);
    return card;
}

async function openArticle(item) {
    articleRequest?.abort();
    const controller = new AbortController();
    articleRequest = controller;
    const text = dialog.querySelector('#article-text');
    dialog.querySelector('h2').textContent = item.title;
    text.textContent = 'Загрузка…';
    dialog.showModal();
    try {
        const article = await request({ id: item.id }, controller.signal);
        if (!controller.signal.aborted) {
            text.textContent = article.summary + '\n\n' + article.text;
        }
    } catch {
        if (!controller.signal.aborted) text.textContent = 'Не удалось загрузить новость.';
    }
}

function pageButton(label, page, disabled) {
    const button = element('button', label);
    button.type = 'button';
    button.disabled = disabled;
    button.addEventListener('click', () => {
        load(page);
        form.scrollIntoView({ block: 'start' });
    });
    return button;
}

function showPages() {
    pagination.replaceChildren();
    const pages = Math.ceil(results.total / 5);
    if (pages <= 1) return;
    pagination.append(pageButton('Назад', results.page - 1, results.page === 1));
    for (let number = 1; number <= pages; number++) {
        const button = pageButton(number, number, false);
        if (number === results.page) button.setAttribute('aria-current', 'page');
        pagination.append(button);
    }
    pagination.append(pageButton('Далее', results.page + 1, results.page === pages));
}

function render(items, append = false, restored = false) {
    if (!append) list.replaceChildren();
    for (const item of items) {
        const node = isNews ? newsCard(item) : element('li', item);
        if (restored) node.classList.add('restored');
        list.append(node);
    }
    count.textContent = isNews ? 'Найдено новостей: ' + results.total
        : 'Показано ' + results.items.length + ' из ' + results.total;
    savedNote.hidden = !list.querySelector('.restored');
    status.textContent = results.total ? '' : 'Ничего не найдено. Измените запрос.';
    if (isNews) showPages();
    else more.hidden = results.items.length >= results.total;
}

async function load(page = 1, append = false, refresh = false) {
    clearTimeout(timer);
    searchRequest?.abort();
    const controller = new AbortController();
    searchRequest = controller;
    const params = { query: query.value.trim(), sort: sort.value, page };
    if (more) more.disabled = true;
    if (!refresh) status.textContent = 'Загрузка…';
    try {
        const data = await request(params, controller.signal);
        if (controller.signal.aborted) return;
        if (refresh && data.page === results.page && data.total === results.total &&
            JSON.stringify(data.items) === JSON.stringify(results.items)) return;
        if (append && data.page !== page) return load();
        const items = append ? results.items.concat(data.items) : data.items;
        results = { ...params, page: data.page, items, total: data.total };
        render(data.items, append);
        saveCookie(cookieName, results);
    } catch {
        if (!controller.signal.aborted) {
            status.textContent = 'Загрузка не удалась. Повторите поиск.';
        }
    } finally {
        if (more && !controller.signal.aborted) more.disabled = false;
    }
}

form.addEventListener('submit', event => {
    event.preventDefault();
    load();
});
query.addEventListener('input', () => {
    clearTimeout(timer);
    searchRequest?.abort();
    if (more) more.disabled = true;
    if (pagination) pagination.replaceChildren();
    timer = setTimeout(() => load(), 300);
});
sort.addEventListener('change', () => load());

if (isNews) {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => articleRequest?.abort());
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
} else {
    more.addEventListener('click', () => load(results.page + 1, true));
}

const saved = readCookie(cookieName);
if (saved && Array.isArray(saved.items) && typeof saved.query === 'string' &&
    Number.isInteger(saved.page) && ['default', 'asc', 'desc'].includes(saved.sort)) {
    results = saved;
    query.value = saved.query;
    sort.value = saved.sort;
    render(saved.items, false, true);
    if (isNews) load(saved.page, false, true);
} else {
    load();
}
