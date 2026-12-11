<?php
$pages = ['nickname' => 'Поиск', 'news' => 'Новости', 'schedule' => 'Расписание'];
$page = $_GET['page'] ?? 'nickname';
if (!is_string($page) || !isset($pages[$page])) {
    $page = 'nickname';
}
$isNews = $page === 'news';
?>
<!doctype html>
<html lang="ru">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= $pages[$page] ?> · Лабораторная № 6</title>
    <link rel="stylesheet" href="styles.css?v=<?= filemtime(__DIR__ . '/styles.css') ?>">
    <script type="module" src="js/<?= $page === 'schedule' ? 'schedule.js?v=' . filemtime(__DIR__ . '/js/schedule.js') : 'search.js' ?>"></script>
</head>
<body>
    <header class="site-header">
        <span class="lab">Лабораторная № 6</span>
        <nav aria-label="Задания">
            <?php foreach ($pages as $key => $label): ?>
                <a href="?page=<?= $key ?>" <?= $page === $key ? 'aria-current="page"' : '' ?>><?= $label ?></a>
            <?php endforeach; ?>
        </nav>
    </header>
    <main class="panel <?= $page ?>" data-page="<?= $page ?>">
        <?php if ($page === 'schedule'): ?>
            <section class="schedule-head">
                <div class="date-strip">
                    <h1>Расписание</h1>
                    <time id="today" tabindex="0"></time>
                    <span id="week" tabindex="0"></span>
                </div>
                <form id="filters">
                    <div class="search-line">
                        <input type="search" name="subject" maxlength="90" placeholder="Поиск предмета" aria-label="Название предмета">
                        <button class="search-button" type="submit" aria-label="Найти предмет"></button>
                    </div>
                    <div class="selects">
                        <select name="course" aria-label="Курс"><option value="">Все курсы</option></select>
                        <select name="group" aria-label="Группа"><option value="">Все группы</option></select>
                        <select name="day" aria-label="День недели">
                            <option value="today">Сегодня</option>
                            <option value="all">Вся неделя</option>
                            <option value="1">Понедельник</option>
                            <option value="2">Вторник</option>
                            <option value="3">Среда</option>
                            <option value="4">Четверг</option>
                            <option value="5">Пятница</option>
                            <option value="6">Суббота</option>
                            <option value="7">Воскресенье</option>
                        </select>
                    </div>
                </form>
            </section>
            <div class="results schedule-results">
                <div class="result-meta">
                    <strong id="schedule-title"></strong>
                    <select name="weekView" aria-label="Неделя расписания" form="filters">
                        <option value="current">Эта неделя</option>
                        <option value="next">Следующая неделя</option>
                    </select>
                    <button class="action" id="reset" type="button">Сбросить фильтры</button>
                </div>
                <p id="status" role="status">Загрузка расписания…</p>
                <div id="lessons"></div>
            </div>
        <?php else: ?>
            <h1><?= $isNews ? 'Новости' : 'Поиск по никнеймам' ?></h1>
            <form id="search-form">
                <div class="search-line">
                    <input type="search" name="query" maxlength="90" placeholder="<?= $isNews ? 'Поиск по тексту новостей' : 'Введите никнейм' ?>" aria-label="Поисковый запрос">
                    <button type="submit" class="search-button" aria-label="Найти"></button>
                </div>
                <select name="sort" aria-label="Сортировка">
                    <option value="default">По умолчанию</option>
                    <option value="asc">По алфавиту ↑</option>
                    <option value="desc">По алфавиту ↓</option>
                </select>
            </form>
            <div class="results">
                <div class="result-meta">
                    <strong id="count"></strong>
                    <span class="saved-note" hidden>Из cookies</span>
                </div>
                <p id="status" role="status">Загрузка…</p>
                <?php if ($isNews): ?>
                    <div id="list"></div>
                    <nav id="pagination" aria-label="Страницы новостей"></nav>
                    <dialog aria-labelledby="article-title">
                        <button type="button" class="close" aria-label="Закрыть">×</button>
                        <h2 id="article-title"></h2>
                        <p id="article-text" aria-live="polite"></p>
                    </dialog>
                <?php else: ?>
                    <ol id="list"></ol>
                    <button id="more" class="more" type="button" hidden>Загрузить ещё</button>
                <?php endif; ?>
            </div>
        <?php endif; ?>
    </main>
</body>
</html>
