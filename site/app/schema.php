<?php
if (!defined('MK')) exit;
const MK_VERSION = 1;
/* Every statement is safe to run again, so installing a newer build upgrades in place. */
function mk_schema(): array {
  $id = 'id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY';
  $t = [
  'settings' => "k VARCHAR(60) NOT NULL PRIMARY KEY, v MEDIUMTEXT",
  'users' => "$id, username VARCHAR(20) NOT NULL, display VARCHAR(30) NOT NULL, email VARCHAR(190) NULL, email_ok TINYINT NOT NULL DEFAULT 0, pw VARCHAR(255) NOT NULL, birth DATE NULL, status VARCHAR(12) NOT NULL DEFAULT 'active', bio VARCHAR(1000) NOT NULL DEFAULT '', avatar TEXT, av MEDIUMTEXT, sparks INT NOT NULL DEFAULT 0, priv VARCHAR(400) NOT NULL DEFAULT '{}', twofa TEXT, theme VARCHAR(8) NOT NULL DEFAULT 'dark', joined INT NOT NULL, seen INT NOT NULL DEFAULT 0, del_at INT NULL, sys TINYINT NOT NULL DEFAULT 0, UNIQUE KEY un (username), UNIQUE KEY em (email), KEY seen (seen)",
  'sessions' => "id CHAR(64) NOT NULL PRIMARY KEY, uid INT UNSIGNED NOT NULL, csrf CHAR(32) NOT NULL, ip VARCHAR(60), ua VARCHAR(160), created INT NOT NULL, seen INT NOT NULL, reauth INT NOT NULL DEFAULT 0, KEY uid (uid)",
  'tokens' => "id CHAR(64) NOT NULL PRIMARY KEY, uid INT UNSIGNED NOT NULL, kind VARCHAR(12) NOT NULL, exp INT NOT NULL, data VARCHAR(255)",
  'throttle' => "k CHAR(40) NOT NULL PRIMARY KEY, n INT NOT NULL, t INT NOT NULL",
  'seclog' => "$id, uid INT UNSIGNED NULL, ev VARCHAR(30) NOT NULL, ip VARCHAR(60), ua VARCHAR(160), at INT NOT NULL, KEY uid (uid), KEY at (at)",
  'friends' => "a INT UNSIGNED NOT NULL, b INT UNSIGNED NOT NULL, st TINYINT NOT NULL DEFAULT 0, at INT NOT NULL, PRIMARY KEY (a,b), KEY b (b)",
  'follows' => "a INT UNSIGNED NOT NULL, b INT UNSIGNED NOT NULL, at INT NOT NULL, PRIMARY KEY (a,b), KEY b (b)",
  'blocks' => "a INT UNSIGNED NOT NULL, b INT UNSIGNED NOT NULL, PRIMARY KEY (a,b), KEY b (b)",
  'messages' => "$id, a INT UNSIGNED NOT NULL, b INT UNSIGNED NOT NULL, frm INT UNSIGNED NOT NULL, body VARCHAR(1000) NOT NULL, at INT NOT NULL, seen TINYINT NOT NULL DEFAULT 0, hid TINYINT NOT NULL DEFAULT 0, KEY ab (a,b,id), KEY b (b)",
  'chat' => "$id, room VARCHAR(20) NOT NULL, uid INT UNSIGNED NOT NULL, body VARCHAR(400) NOT NULL, at INT NOT NULL, hid TINYINT NOT NULL DEFAULT 0, KEY room (room,id)",
  'notifs' => "$id, uid INT UNSIGNED NOT NULL, kind VARCHAR(16) NOT NULL, txt VARCHAR(255) NOT NULL, url VARCHAR(190) NOT NULL DEFAULT '', at INT NOT NULL, seen TINYINT NOT NULL DEFAULT 0, KEY uid (uid,id)",
  'exps' => "$id, uid INT UNSIGNED NOT NULL, gid INT UNSIGNED NULL, title VARCHAR(60) NOT NULL, descr VARCHAR(2000) NOT NULL DEFAULT '', genre VARCHAR(20) NOT NULL DEFAULT 'adventure', tags VARCHAR(120) NOT NULL DEFAULT '', mature VARCHAR(10) NOT NULL DEFAULT 'everyone', vis VARCHAR(10) NOT NULL DEFAULT 'private', status VARCHAR(10) NOT NULL DEFAULT 'draft', feat TINYINT NOT NULL DEFAULT 0, thumb VARCHAR(60) NOT NULL DEFAULT '', ver INT NOT NULL DEFAULT 0, draft MEDIUMBLOB, plays INT NOT NULL DEFAULT 0, likes INT NOT NULL DEFAULT 0, dislikes INT NOT NULL DEFAULT 0, favs INT NOT NULL DEFAULT 0, created INT NOT NULL, updated INT NOT NULL, maint TINYINT NOT NULL DEFAULT 0, KEY uid (uid), KEY pub (status,vis,updated)",
  'versions' => "$id, exp INT UNSIGNED NOT NULL, n INT NOT NULL, data MEDIUMBLOB, notes VARCHAR(500) NOT NULL DEFAULT '', uid INT UNSIGNED NOT NULL, at INT NOT NULL, UNIQUE KEY en (exp,n)",
  'collabs' => "exp INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, role VARCHAR(10) NOT NULL, st TINYINT NOT NULL DEFAULT 0, PRIMARY KEY (exp,uid)",
  'votes' => "exp INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, v TINYINT NOT NULL, PRIMARY KEY (exp,uid)",
  'favs' => "exp INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, at INT NOT NULL, PRIMARY KEY (exp,uid)",
  'plays' => "$id, exp INT UNSIGNED NOT NULL, uid INT UNSIGNED NULL, at INT NOT NULL, seen INT NOT NULL, dev VARCHAR(8) NOT NULL DEFAULT '', KEY exp (exp,at), KEY uid (uid,at), KEY seen (seen)",
  'saves' => "exp INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, data TEXT, at INT NOT NULL, PRIMARY KEY (exp,uid)",
  'hidden' => "uid INT UNSIGNED NOT NULL, exp INT UNSIGNED NOT NULL, PRIMARY KEY (uid,exp)",
  'comments' => "$id, exp INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, body VARCHAR(500) NOT NULL, at INT NOT NULL, hid TINYINT NOT NULL DEFAULT 0, KEY exp (exp,id)",
  'items' => "$id, uid INT UNSIGNED NOT NULL, name VARCHAR(50) NOT NULL, descr VARCHAR(600) NOT NULL DEFAULT '', slot VARCHAR(8) NOT NULL, price INT NOT NULL DEFAULT 0, data MEDIUMTEXT, status VARCHAR(10) NOT NULL DEFAULT 'pending', note VARCHAR(300) NOT NULL DEFAULT '', sales INT NOT NULL DEFAULT 0, created INT NOT NULL, KEY st (status,slot), KEY uid (uid)",
  'inv' => "$id, uid INT UNSIGNED NOT NULL, item INT UNSIGNED NOT NULL, src VARCHAR(12) NOT NULL DEFAULT 'buy', at INT NOT NULL, UNIQUE KEY ui (uid,item), KEY item (item)",
  'outfits' => "$id, uid INT UNSIGNED NOT NULL, name VARCHAR(30) NOT NULL, data TEXT, KEY uid (uid)",
  'ledger' => "$id, uid INT UNSIGNED NOT NULL, amt INT NOT NULL, bal INT NOT NULL, kind VARCHAR(14) NOT NULL, ref VARCHAR(40) NOT NULL DEFAULT '', note VARCHAR(200) NOT NULL DEFAULT '', actor INT UNSIGNED NULL, at INT NOT NULL, idem VARCHAR(64) NULL, UNIQUE KEY idem (idem), KEY uid (uid,id)",
  'groups' => "$id, uid INT UNSIGNED NOT NULL, name VARCHAR(50) NOT NULL, descr VARCHAR(1500) NOT NULL DEFAULT '', color VARCHAR(7) NOT NULL DEFAULT '#ff7a1a', emblem VARCHAR(3) NOT NULL DEFAULT '', open TINYINT NOT NULL DEFAULT 1, status VARCHAR(10) NOT NULL DEFAULT 'active', created INT NOT NULL, UNIQUE KEY name (name)",
  'granks' => "$id, gid INT UNSIGNED NOT NULL, lvl INT NOT NULL, name VARCHAR(30) NOT NULL, perms VARCHAR(200) NOT NULL DEFAULT '', UNIQUE KEY gl (gid,lvl)",
  'gmembers' => "gid INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, lvl INT NOT NULL DEFAULT 1, at INT NOT NULL, PRIMARY KEY (gid,uid), KEY uid (uid)",
  'gposts' => "$id, gid INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, kind VARCHAR(5) NOT NULL DEFAULT 'wall', title VARCHAR(80) NOT NULL DEFAULT '', body VARCHAR(1500) NOT NULL, at INT NOT NULL, hid TINYINT NOT NULL DEFAULT 0, KEY gid (gid,kind,id)",
  'glog' => "$id, gid INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, txt VARCHAR(200) NOT NULL, at INT NOT NULL, KEY gid (gid,id)",
  'tickets' => "$id, uid INT UNSIGNED NULL, email VARCHAR(190) NOT NULL DEFAULT '', tok CHAR(64) NULL, cat VARCHAR(30) NOT NULL, dev VARCHAR(20) NOT NULL DEFAULT '', subj VARCHAR(120) NOT NULL, st VARCHAR(12) NOT NULL DEFAULT 'new', pri TINYINT NOT NULL DEFAULT 2, team VARCHAR(20) NOT NULL DEFAULT 'support', asg INT UNSIGNED NULL, cid INT UNSIGNED NULL, created INT NOT NULL, updated INT NOT NULL, rate TINYINT NULL, ai TEXT, code VARCHAR(30) NOT NULL DEFAULT '', KEY st (st,pri), KEY uid (uid)",
  'tmsgs' => "$id, tid INT UNSIGNED NOT NULL, uid INT UNSIGNED NULL, kind VARCHAR(6) NOT NULL, body TEXT NOT NULL, at INT NOT NULL, KEY tid (tid,id)",
  'articles' => "$id, cat VARCHAR(40) NOT NULL, slug VARCHAR(80) NOT NULL, title VARCHAR(120) NOT NULL, body MEDIUMTEXT, st VARCHAR(10) NOT NULL DEFAULT 'published', internal TINYINT NOT NULL DEFAULT 0, ver INT NOT NULL DEFAULT 1, uid INT UNSIGNED NULL, updated INT NOT NULL, yes INT NOT NULL DEFAULT 0, nope INT NOT NULL DEFAULT 0, UNIQUE KEY slug (slug)",
  'artvers' => "$id, art INT UNSIGNED NOT NULL, ver INT NOT NULL, title VARCHAR(120), body MEDIUMTEXT, uid INT UNSIGNED NULL, at INT NOT NULL, KEY art (art)",
  'cases' => "$id, kind VARCHAR(10) NOT NULL, ref INT UNSIGNED NOT NULL DEFAULT 0, tuid INT UNSIGNED NULL, rep INT UNSIGNED NULL, cat VARCHAR(30) NOT NULL, detail VARCHAR(1500) NOT NULL DEFAULT '', snap MEDIUMTEXT, st VARCHAR(12) NOT NULL DEFAULT 'new', pri TINYINT NOT NULL DEFAULT 2, asg INT UNSIGNED NULL, created INT NOT NULL, updated INT NOT NULL, ai TEXT, ration VARCHAR(1000) NOT NULL DEFAULT '', dup INT UNSIGNED NULL, KEY st (st,pri), KEY t (kind,ref), KEY tuid (tuid)",
  'cnotes' => "$id, cid INT UNSIGNED NOT NULL, uid INT UNSIGNED NULL, kind VARCHAR(8) NOT NULL DEFAULT 'note', body VARCHAR(2000) NOT NULL, at INT NOT NULL, KEY cid (cid)",
  'actions' => "$id, uid INT UNSIGNED NOT NULL, cid INT UNSIGNED NULL, kind VARCHAR(14) NOT NULL, ref VARCHAR(30) NOT NULL DEFAULT '', policy VARCHAR(60) NOT NULL, reason VARCHAR(1000) NOT NULL, note VARCHAR(1000) NOT NULL DEFAULT '', until INT NULL, actor INT UNSIGNED NOT NULL, appr INT UNSIGNED NULL, ovr TINYINT NOT NULL DEFAULT 0, st VARCHAR(10) NOT NULL DEFAULT 'active', at INT NOT NULL, ack TINYINT NOT NULL DEFAULT 0, KEY uid (uid,st), KEY st (st)",
  'appeals' => "$id, act INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, body VARCHAR(2000) NOT NULL, st VARCHAR(10) NOT NULL DEFAULT 'submitted', rev INT UNSIGNED NULL, ration VARCHAR(1000) NOT NULL DEFAULT '', at INT NOT NULL, done INT NULL, KEY st (st), KEY act (act)",
  'roles' => "$id, name VARCHAR(40) NOT NULL, perms TEXT, color VARCHAR(7) NOT NULL DEFAULT '#336699', lvl INT NOT NULL DEFAULT 10, UNIQUE KEY name (name)",
  'staff' => "uid INT UNSIGNED NOT NULL PRIMARY KEY, role INT UNSIGNED NOT NULL, allow TEXT, deny TEXT, until INT NULL, owner TINYINT NOT NULL DEFAULT 0, st VARCHAR(10) NOT NULL DEFAULT 'active', since INT NOT NULL",
  'apps' => "$id, uid INT UNSIGNED NOT NULL, role VARCHAR(40) NOT NULL, ans TEXT, st VARCHAR(14) NOT NULL DEFAULT 'submitted', notes TEXT, at INT NOT NULL, KEY st (st)",
  'audit' => "$id, at INT NOT NULL, actor INT UNSIGNED NULL, role VARCHAR(40) NOT NULL DEFAULT '', act VARCHAR(40) NOT NULL, target VARCHAR(60) NOT NULL DEFAULT '', reason VARCHAR(500) NOT NULL DEFAULT '', data TEXT, prev CHAR(64) NOT NULL, hash CHAR(64) NOT NULL, KEY at (at), KEY actor (actor)",
  'anns' => "$id, title VARCHAR(100) NOT NULL, body VARCHAR(2000) NOT NULL, on1 TINYINT NOT NULL DEFAULT 1, uid INT UNSIGNED NOT NULL, at INT NOT NULL",
  'incidents' => "$id, title VARCHAR(120) NOT NULL, sev TINYINT NOT NULL, st VARCHAR(12) NOT NULL DEFAULT 'open', lead1 INT UNSIGNED NULL, pub TINYINT NOT NULL DEFAULT 0, created INT NOT NULL, closed INT NULL",
  'incups' => "$id, inc INT UNSIGNED NOT NULL, uid INT UNSIGNED NOT NULL, body VARCHAR(1500) NOT NULL, pub TINYINT NOT NULL DEFAULT 0, at INT NOT NULL, KEY inc (inc)",
  'invites' => "code VARCHAR(20) NOT NULL PRIMARY KEY, uid INT UNSIGNED NOT NULL, left1 INT NOT NULL, exp INT NOT NULL",
  'ailog' => "$id, kind VARCHAR(16) NOT NULL, prov VARCHAR(12) NOT NULL, model VARCHAR(80) NOT NULL, ms INT NOT NULL, ok TINYINT NOT NULL, err VARCHAR(255) NOT NULL DEFAULT '', uid INT UNSIGNED NULL, rate TINYINT NULL, at INT NOT NULL, KEY at (at)",
  'maillog' => "$id, rcpt VARCHAR(80) NOT NULL, subj VARCHAR(150) NOT NULL, ok TINYINT NOT NULL, err VARCHAR(255) NOT NULL DEFAULT '', at INT NOT NULL",
  'unotes' => "$id, uid INT UNSIGNED NOT NULL, staff INT UNSIGNED NOT NULL, body VARCHAR(1000) NOT NULL, at INT NOT NULL, KEY uid (uid)",
  'errors' => "$id, msg VARCHAR(500) NOT NULL, loc VARCHAR(160) NOT NULL, at INT NOT NULL",
  ];
  $o = []; foreach ($t as $n => $d) $o[$n] = "CREATE TABLE IF NOT EXISTS {{$n}} ($d) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
  return $o;
}
/* Changes for sites installed from an older build: version => statements. Each runs once. */
function mk_upgrades(): array { return []; }
function mk_migrate(): void { foreach (mk_schema() as $s) q($s); $v = (int)setting('schema', '0'); if ($v) foreach (mk_upgrades() as $n => $L) if ($n > $v) foreach ($L as $s) q($s); set_setting('schema', MK_VERSION); }
