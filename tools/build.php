<?php
/* Packs site/ into one installer file: php tools/build.php */
$S = dirname(__DIR__) . '/site'; $P = []; $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($S, FilesystemIterator::SKIP_DOTS));
foreach ($it as $f) { $n = str_replace('\\', '/', substr($f->getPathname(), strlen($S) + 1)); if (in_array($n, ['app/config.php', 'app/files.json']) || (str_starts_with($n, 'media/') && !preg_match('~^media/(seed_|\.htaccess)~', $n))) continue; $P[$n] = base64_encode(file_get_contents($f->getPathname())); }
ksort($P); $j = json_encode($P); $o = file_get_contents(__DIR__ . '/installer.php'); $o = str_replace(['@@BUILD@@', '@@HASH@@'], [substr(hash('sha256', $j), 0, 12), hash('sha256', $j)], $o); $d = dirname(__DIR__) . '/dist'; if (!is_dir($d)) mkdir($d); file_put_contents("$d/makoria.php", rtrim($o) . chunk_split(base64_encode(gzcompress($j, 9)), 120, "\n")); echo count($P) . ' files, ' . round(filesize("$d/makoria.php") / 1024) . " KB\n";
