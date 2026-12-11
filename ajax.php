<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond($data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$type = $_POST['type'] ?? $_GET['type'] ?? null;
if ($type === null && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $type = 'nickname';
}
if (!in_array($type, ['nickname', 'news'], true)) {
    respond(['error' => 'Укажите type=nickname или type=news.'], 400);
}

try {
    $json = file_get_contents(__DIR__ . '/data/' . $type . '.json');
    $items = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
} catch (Throwable $exception) {
    respond(['error' => 'Не удалось прочитать данные.'], 500);
}

if (isset($_POST['id']) && $type === 'news') {
    foreach ($items as $item) {
        if ((string) $item['id'] === $_POST['id']) {
            respond($item);
        }
    }
    respond(['error' => 'Новость не найдена.'], 404);
}

if (!isset($_POST['page'])) {
    respond($items);
}

$query = $_POST['query'] ?? '';
$sort = $_POST['sort'] ?? 'default';
$page = filter_var($_POST['page'], FILTER_VALIDATE_INT);
if (!is_string($query) || strlen($query) > 400 || !$page || $page < 1 ||
    !in_array($sort, ['default', 'asc', 'desc'], true)) {
    respond(['error' => 'Некорректные параметры поиска.'], 400);
}

$words = preg_split('/\s+/u', trim($query), -1, PREG_SPLIT_NO_EMPTY);
$results = [];
foreach ($items as $item) {
    $text = $type === 'news' ? $item['title'] . ' ' . $item['summary'] . ' ' . $item['text'] : $item;
    foreach ($words as $word) {
        if (!preg_match('/' . preg_quote($word, '/') . '/iu', $text)) {
            continue 2;
        }
    }
    if ($type === 'news') {
        unset($item['text']);
    }
    $results[] = $item;
}

if ($sort !== 'default') {
    $upper = preg_split('//u', 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯё', -1, PREG_SPLIT_NO_EMPTY);
    $lower = preg_split('//u', 'абвгдеежзийклмнопрстуфхцчшщъыьэюяе', -1, PREG_SPLIT_NO_EMPTY);
    $letters = array_combine($upper, $lower);
    $keys = array_map(function ($item) use ($type, $letters) {
        $title = $type === 'news' ? $item['title'] : $item;
        return strtolower(strtr($title, $letters));
    }, $results);
    array_multisort($keys, $sort === 'asc' ? SORT_ASC : SORT_DESC, SORT_NATURAL, $results);
}

$limit = $type === 'news' ? 5 : 10;
$total = count($results);
$page = min($page, max(1, (int) ceil($total / $limit)));
respond([
    'items' => array_slice($results, ($page - 1) * $limit, $limit),
    'page' => $page,
    'total' => $total
]);
