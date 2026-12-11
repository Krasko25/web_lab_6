import { readCookie, saveCookie, element } from './common.js';

const form = document.querySelector('#filters');
const { subject, course, group, day, weekView } = form.elements;
const today = document.querySelector('#today');
const week = document.querySelector('#week');
const title = document.querySelector('#schedule-title');
const status = document.querySelector('#status');
const list = document.querySelector('#lessons');
const defaults = { course: '3', group: 'ИВТ-1', subject: '', day: 'today', weekView: 'current' };
const days = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
let lessons;
let bells;
let current;
let expanded;

function updateDate() {
    const now = new Date();
    const weekday = now.getDay() || 7;
    const monday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - weekday + 1);
    const thursday = new Date(monday + 3 * 86400000);
    const january = Date.UTC(thursday.getUTCFullYear(), 0, 1);
    const number = Math.floor((thursday - january) / 604800000) + 1;
    const weeksSinceLower = (monday - Date.UTC(2026, 8, 7)) / 604800000;
    const lower = weeksSinceLower % 2 === 0;
    current = { now, weekday, lower };
    today.textContent = now.toLocaleDateString('ru-RU');
    today.dateTime = today.textContent.split('.').reverse().join('-');
    week.textContent = lower ? 'Нижняя неделя' : 'Верхняя неделя';
    weekView.options[0].textContent = lower ? 'Эта неделя · нижняя' : 'Эта неделя · верхняя';
    weekView.options[1].textContent = lower ? 'Следующая · верхняя' : 'Следующая · нижняя';
    for (const field of [today, week]) {
        field.dataset.tip = 'Учебная неделя № ' + number;
        field.setAttribute('aria-label', field.textContent + ', ' + field.dataset.tip);
    }
}

function audience(lesson) {
    if (lesson.groups) return group.value || lesson.groups.join(', ');
    return 'Все группы';
}

function lessonCard(lesson, index) {
    const date = new Date(current.now);
    const offset = weekView.value === 'next' ? 7 : 0;
    date.setDate(date.getDate() + lesson.day - current.weekday + offset);
    const bell = bells.find(item => item.number === lesson.period);
    const time = bell?.start && bell.end ? bell.start + ' – ' + bell.end : 'Время не указано';
    const card = element('section', '', 'lesson');
    const button = element('button', '', 'lesson-summary');
    button.type = 'button';
    const details = element('div', '', 'lesson-details');
    details.id = 'details-' + index;
    details.hidden = true;
    button.setAttribute('aria-controls', details.id);
    button.setAttribute('aria-expanded', 'false');
    const dateBox = element('span', days[lesson.day - 1]);
    dateBox.append(element('small', date.toLocaleDateString('ru-RU')));
    const timeBox = element('span', lesson.period + ' пара');
    timeBox.append(element('small', time));
    const subjectBox = element('span', lesson.subject);
    if (lesson.teacher) subjectBox.append(element('small', lesson.teacher));
    if (lesson.example) subjectBox.append(element('small', 'Учебный пример'));
    if (!course.value || (lesson.groups && !group.value)) {
        subjectBox.append(element('small', [!course.value && lesson.course + ' курс', !group.value && audience(lesson)].filter(Boolean).join(' · ')));
    }
    button.append(dateBox, timeBox, subjectBox);
    if (lesson.room) button.append(element('span', 'ауд. ' + lesson.room, 'room'));
    const frequency = { both: 'Каждую неделю', upper: 'По верхним неделям', lower: 'По нижним неделям' };
    details.append(
        element('strong', [lesson.subject, lesson.kind].filter(Boolean).join(' · ')),
        element('p', [lesson.course + ' курс, ' + audience(lesson), lesson.teacher].filter(Boolean).join(' · ')),
        element('p', (lesson.room ? 'Аудитория ' + lesson.room + ' · ' : '') + time),
        element('p', frequency[lesson.week])
    );
    button.addEventListener('click', () => {
        if (expanded && expanded !== button) {
            expanded.setAttribute('aria-expanded', 'false');
            expanded.nextElementSibling.hidden = true;
        }
        details.hidden = !details.hidden;
        button.setAttribute('aria-expanded', String(!details.hidden));
        expanded = details.hidden ? null : button;
    });
    card.append(button, details);
    return card;
}

function render() {
    const next = weekView.value === 'next';
    const parity = current.lower !== next ? 'lower' : 'upper';
    day.options[0].textContent = next ? days[current.weekday - 1] + ' (+7 дней)' : 'Сегодня, ' + days[current.weekday - 1].toLowerCase();
    const selectedDay = day.value === 'today' ? current.weekday : Number(day.value);
    const words = subject.value.toLowerCase().replaceAll('веб', 'web').trim().split(/\s+/);
    const filtered = lessons.filter(item =>
        (item.week === 'both' || item.week === parity) &&
        (!course.value || String(item.course) === course.value) &&
        (!item.groups || !group.value || item.groups.includes(group.value)) &&
        (day.value === 'all' || item.day === selectedDay) &&
        words.every(word => item.subject.toLowerCase().includes(word))
    );
    filtered.sort((a, b) => a.day - b.day || a.period - b.period);
    expanded = null;
    list.replaceChildren(...filtered.map(lessonCard));
    const periodLabel = day.value === 'all' ? 'Вся неделя' : days[selectedDay - 1];
    title.textContent = [course.value && course.value + ' курс', group.value, periodLabel].filter(Boolean).join(' · ');
    status.textContent = filtered.length ? '' : 'По выбранным условиям занятий нет.';
}

function apply(values, restored) {
    for (const name of Object.keys(defaults)) {
        const input = form.elements[name];
        const value = values[name];
        input.value = typeof value === 'string' ? value : defaults[name];
        if (input.selectedIndex === -1) input.value = defaults[name];
        input.classList.toggle('restored', restored && input.value !== defaults[name]);
    }
    render();
}

function change() {
    render();
    saveCookie('lab6_filters', Object.fromEntries(new FormData(form)));
}

async function getData(file) {
    const response = await fetch('data/' + file + '.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(file);
    return response.json();
}

function checkDay() {
    if (new Date().toDateString() === current.now.toDateString()) return;
    updateDate();
    render();
}

async function start() {
    updateDate();
    try {
        const [schedule, times] = await Promise.all([getData('schedule'), getData('bells')]);
        lessons = schedule.lessons;
        bells = times;
        const courses = [...new Set(lessons.map(lesson => lesson.course))].sort((a, b) => a - b);
        for (const value of courses) {
            course.add(new Option(value + ' курс', value));
        }
        for (const name of schedule.groups) {
            group.add(new Option(name, name));
        }
        const saved = readCookie('lab6_filters');
        apply(saved || defaults, Boolean(saved));
    } catch {
        status.textContent = 'Не удалось загрузить расписание. Обновите страницу.';
        return;
    }
    const changeFilter = event => {
        event.currentTarget.classList.remove('restored');
        change();
    };
    subject.addEventListener('input', changeFilter);
    for (const select of [course, group, day, weekView]) {
        select.addEventListener('change', changeFilter);
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        change();
    });
    document.querySelector('#reset').addEventListener('click', () => {
        apply(defaults, false);
        saveCookie('lab6_filters', defaults);
    });
    setInterval(checkDay, 60000);
    document.addEventListener('visibilitychange', checkDay);
}

start();
