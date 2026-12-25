<?php
/* Makoria - https://github.com/Adventuretimecoder/gamewebsite */
define('MK', 1); const JSONA = ['save_draft', 'publish', 'ai_studio', 's_rvai', 'model_save', 'model_list', 'model_get', 'model_pub', 'model_del', 'design_save', 'cloth_new']; define('ROOT', __DIR__); error_reporting(E_ALL); ini_set('display_errors', '0'); date_default_timezone_set('America/New_York'); mb_internal_encoding('UTF-8');
if (!is_file(ROOT . '/app/config.php')) { http_response_code(503); exit('This site has not been set up yet. Open the installer file you uploaded.'); }
set_error_handler(function ($n, $m, $f, $l) { if (!(error_reporting() & $n)) return false; throw new ErrorException($m, 0, $n, $f, $l); });
try {
  foreach (['core', 'schema', 'ui', 'pages', 'admin', 'actions', 'staff', 'make', 'mod', 'org', 'groups', 'cases', 'support', 'content', 'safety', 'desk', 'live', 'review', 'studioai', 'trade', 'aimod', 'guard'] as $f) require ROOT . "/app/$f.php";
  if (setting('tz')) date_default_timezone_set(setting('tz')); boot_session(); $p = in('p', 20) ?: 'home'; jobs_run(); $post = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
  if (setting('maint', '0') === '1' && !staff(uid()) && !in_array($p, ['login', 'code', 'status', 'do'])) { http_response_code(503); page('Back soon', '<div class="box nar"><h1>We\'ll be right back</h1><p>We\'re working on the site. Check the <a href="?p=status">status page</a> for updates.</p></div>'); }
  if (me()) { if (in_array(me()['status'], ['suspended', 'banned'])) { $s = standing(uid()); if (!$s || !in_array($s['kind'], ['suspend', 'ban'])) q("UPDATE {users} SET status='active' WHERE id=?", [uid()]); } $s = standing(uid()); if ($s) { $a = in('a', 20); if (!($post && in_array($a, ['appeal', 'ack', 'logout'])) && !(in_array($s['kind'], ['suspend', 'ban']) ? false : in_array($p, ['article']))) { if ($post) { if (isset($_SERVER['HTTP_X_JSON']) || in_array($a, JSONA)) json_out(['ok' => false, 'error' => 'Your account has a notice you need to read first. Reload the page.']); fail('Your account has a notice you need to read first.'); } blocked_page($s); } } }
  if (me() && me()['mustname'] && !$post && !in_array($p, ['rename', 'article', 'standing', 'support', 'data', 'held'])) go('?p=rename');
  if ($p === 'do') {
    if (!$post) go('?p=home'); $a = in('a', 20); $j = isset($_SERVER['HTTP_X_JSON']) || in_array($a, JSONA);
    try { if (!preg_match('/^[a-z_0-9]+$/', $a) || !function_exists("a_$a")) fail('Unknown action.'); csrf_check(); $GLOBALS['RELAY'] = 1; $r = "a_$a"(); }
    catch (Relay $e) { if ($j) json_out(['ok' => false, 'relay' => $e->x]); relay_page($e->x); }
    catch (Oops $e) { if ($j) json_out(['ok' => false, 'error' => $e->getMessage()]); flash($e->getMessage(), 'err'); go(back()); }
    if (is_array($r)) { if ($j) json_out($r); go($r['to'] ?? back()); } if ($j) json_out(['ok' => true, 'to' => $r]); go($r);
  }
  if (!preg_match('/^[a-z]+$/', $p) || !function_exists("p_$p")) page404(); "p_$p"();
} catch (Oops $e) { http_response_code(400); page('Something went wrong', '<div class="box nar"><h1>That didn\'t work</h1><p>' . h($e->getMessage()) . '</p><p><a class="b" href="?p=home">Go home</a></p></div>'); }
catch (Throwable $e) {
  while (ob_get_level()) ob_end_clean(); error_log($e); try { ins('errors', ['msg' => mb_substr($e->getMessage(), 0, 500), 'loc' => mb_substr(basename($e->getFile()) . ':' . $e->getLine() . ' ' . ($_GET['p'] ?? '') . ' ' . (is_string($_POST['a'] ?? null) ? $_POST['a'] : ''), 0, 160), 'at' => time()]); } catch (Throwable $x) { }
  if (!headers_sent()) http_response_code(500); if (isset($_SERVER['HTTP_X_JSON']) || in_array($_POST['a'] ?? '', JSONA, true)) { header('Content-Type: application/json'); exit('{"ok":false,"error":"Something broke on our side. Try again in a moment."}'); }
  echo '<!doctype html><meta name="viewport" content="width=device-width"><title>Error</title><body style="font-family:sans-serif;max-width:480px;margin:12vh auto;padding:0 20px"><h1>Something broke on our side</h1><p>Try again in a moment. If it keeps happening, the owner can see the details under Staff panel, Health.</p><p><a href="?p=home">Go home</a></p>'; exit;
}
