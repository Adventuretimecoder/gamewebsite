<?php
/* Packs site/ into two installer files: php tools/build.php
   dist/makoria.php       the update: only files that differ from the release in tools/base.json
   dist/makoria-full.php  the whole site, for a new install or a site older than that release
   To start counting changes from the current code: php tools/build.php --rebase */
set_error_handler(function ($n, $m) { fwrite(STDERR, "$m\n"); exit(1); });
/* zopfli writes the same format as gzcompress, about 4% smaller (apt install zopfli) */
function squeeze(string $s): string { $z = gzcompress($s, 9); if (!getenv('FAST') && trim((string)shell_exec('command -v zopfli')) !== '') { $t = tempnam(sys_get_temp_dir(), 'mk'); file_put_contents($t, $s); shell_exec('zopfli --zlib --i8 ' . escapeshellarg($t)); $x = (string)file_get_contents("$t.zlib"); unlink($t); unlink("$t.zlib"); if (strlen($x) < strlen($z) && gzuncompress($x) === $s) return $x; } return $z; }
function b85(string $s): string { $l = strlen($s); $s .= str_repeat("\0", (4 - $l % 4) % 4); $o = ''; foreach (unpack('N*', $s) as $n) { $c = ''; for ($i = 0; $i < 5; $i++) { $c = B85[$n % 85] . $c; $n = intdiv($n, 85); } $o .= $c; } return "$l:$o"; }
/* The whole site is packed as 8-bit text, which is a fifth smaller. Line ends, zeros and < are swapped out, so a text-mode upload can't break it. */
function pack8(string $s): string { return 'y:' . strtr($s, ["\0" => '=a', "\n" => '=b', "\r" => '=c', '=' => '=d', '<' => '=e']); }
const B85 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;=>?@^_`{|}~/'; /* no < so nothing in it can look like a tag */
$S = dirname(__DIR__) . '/site'; $P = []; $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($S, FilesystemIterator::SKIP_DOTS));
foreach ($it as $f) { $n = str_replace('\\', '/', substr($f->getPathname(), strlen($S) + 1)); if (in_array($n, ['app/config.php', 'app/files.json']) || (str_starts_with($n, 'media/') && !preg_match('~^media/(seed_|\.htaccess)~', $n))) continue; $P[$n] = file_get_contents($f->getPathname()); if (strlen($P[$n]) > 950000 && preg_match('/\.(php|js|html)$/', $n)) exit("$n is too big for InfinityFree, which allows 1 MB\n"); }
uksort($P, fn($a, $b) => [pathinfo($a, PATHINFO_EXTENSION), $a] <=> [pathinfo($b, PATHINFO_EXTENSION), $b]); $h = array_map(fn($c) => substr(hash('sha256', $c), 0, 16), $P); $bf = __DIR__ . '/base.json';
if (($argv[1] ?? '') === '--rebase') { file_put_contents($bf, json_encode($h, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n"); exit("Changes are now counted from this code\n"); }
$base = json_decode(file_get_contents($bf), true); $keep = array_filter($h, fn($x, $n) => ($base[$n] ?? '') === $x, ARRAY_FILTER_USE_BOTH); $d = dirname(__DIR__) . '/dist'; if (!is_dir($d)) mkdir($d); $bad = 0; $src = file_get_contents(__DIR__ . '/installer.php'); $b = substr(hash('sha256', json_encode($h)), 0, 12);
foreach (['makoria.php' => [$keep, 'This is an update. Upload it to the folder of your existing site, then open it in your browser.'], 'makoria-full.php' => [[], 'This is the whole site. Upload it to an EMPTY site folder, or over an existing Makoria site, then open it in your browser.']] as $f => [$K, $w]) {
  $F = array_diff_key($P, $K); $j = json_encode(['keep' => (object)$K, 'files' => array_map('strlen', $F)]) . "\n" . implode('', $F); $o = str_replace(['@@BUILD@@', '@@HASH@@', '@@WHAT@@'], [$b, hash('sha256', $j), $w], $src); file_put_contents("$d/$f", rtrim($o) . chunk_split($K ? b85(squeeze($j)) : pack8(squeeze($j)), 120, "\n")); $z = filesize("$d/$f"); echo "$f: " . count($F) . ' files, ' . round($z / 1024) . " KB\n";
  if ($z > 1000000) { fwrite(STDERR, "$f is too big for InfinityFree, which allows 1 MB\n"); $bad = 1; } /* InfinityFree deletes PHP files over 1 MB. */
}
exit($bad);
