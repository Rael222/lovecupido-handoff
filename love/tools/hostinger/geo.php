<?php
declare(strict_types=1);

// Only the entry URL is routed here. Explicit language folders never pass through this file.
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: private, no-store, max-age=0');

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
if (!in_array($method, ['GET', 'HEAD'], true) || $path !== '/') {
    http_response_code(404);
    exit;
}

$locales = ['pt' => '/', 'ko' => '/ko/', 'ja' => '/ja/', 'en' => '/en/'];
$preference = $_COOKIE['lc_lang'] ?? '';
$country = strtoupper($_SERVER['HTTP_CF_IPCOUNTRY'] ?? $_SERVER['GEOIP_COUNTRY_CODE'] ?? '');
$search_crawler = preg_match('/\b(googlebot|bingbot|duckduckbot|applebot|yeti|baiduspider)\b/i', $_SERVER['HTTP_USER_AGENT'] ?? '');

$destination = '/';
if (!$search_crawler) {
    if (is_string($preference) && isset($locales[$preference])) {
        $destination = $locales[$preference];
    } elseif (preg_match('/^[A-Z]{2}$/D', $country)) {
        $destination = ['BR' => '/', 'XX' => '/', 'KR' => '/ko/', 'JP' => '/ja/'][$country] ?? '/en/';
    }
}

if ($destination !== '/') {
    $query = $_SERVER['QUERY_STRING'] ?? '';
    if ($query !== '' && !preg_match('/[\x00-\x20\x7F]/', $query)) {
        $destination .= '?' . $query;
    }
    header('Location: ' . $destination, true, 302);
    exit;
}

if ($method === 'GET') {
    readfile(__DIR__ . '/index.html');
}
