<?php
/* Turns the list from stock.mjs into site/app/stock.json: node tools/stock.mjs | php tools/stock.php */
define('MK', 1); define('ROOT', __DIR__ . '/../site'); function setting(string $k, string $d = ''): string { return $d; } function throttle() { return true; }
$load = fn($f) => eval('?>' . str_replace(['function setting(', 'function throttle(', "require __DIR__ . '/config.php'"], ['function setting0(', 'function throttle0(', '[]'], file_get_contents(ROOT . "/app/$f.php"))); @unlink(ROOT . '/app/stock.json'); $load('core'); $load('review');
$S = $M = []; foreach (json_decode(stream_get_contents(STDIN), true) as $g) { $d = clean_game(json_encode($g)); $S += part_sigs($d) + code_sigs($d); foreach (array_keys((array)$d['meshes']) as $m) $M[$m] = 1; } $k = array_keys($S); sort($k);
file_put_contents(ROOT . '/app/stock.json', json_encode(['s' => base64_encode(pack('V*', ...$k)), 'm' => array_keys($M)])); echo count($k) . ' positions, ' . count($M) . " custom shapes\n";
