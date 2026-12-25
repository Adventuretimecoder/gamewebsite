<?php
if (!defined('MK')) exit;
/* The Studio assistant: it talks, builds, changes and scripts. Everything it sends back is checked here before Studio uses it. */
const SCRIPT_API = <<<'T'
SCRIPT LANGUAGE: Luau-like. Only this API exists. Methods use a colon, properties a dot.
workspace:Find(name) (part, group piece or NPC, nil if missing), :FindAll(name), :GetGroup(group), :GetNPCs(), :GetChildren(), :Raycast(from, direction) -> {Position, Normal, Distance, Part}, workspace.Gravity
script.Parent is the part a part script sits on.
Part: Name, Position, Rotation, Size (Vector3), Color (Color3), Material, Transparency 0..1, Glow 0..3, Text, Anchored, CanCollide, Velocity, Effect ("fire","smoke","sparkle","magic","fountain","snow","confetti","bubbles",""), Forward, Up, Right, Group, Shape; events Touched(hit), TouchEnded(hit), Clicked(who); :Destroy() :Clone() :Tween({Position=,Rotation=,Size=,Color=,Transparency=}, seconds) :Impulse(v3) :LookAt(v3) :Explode() :SetAttribute(k,v) :GetAttribute(k)
Instance.new("Part"|"Ball"|"Cylinder"|"Wedge"|"Cone"|"Pyramid"|"Ring"|"Pipe"|"Capsule"|"Dome"|"Star"|"Heart"|"Gear"|"Arch"|"Gem"|"Egg"|"Spring"|"NPC") makes an anchored part; then set its properties.
player and NPC: Name, Health, MaxHealth, Speed (16), JumpPower (26), Position, Velocity, Forward, IsPlayer, Alive, Seated; :Damage(n) :Heal(n) :Kill() :Teleport(v3) :Say(text) :Push(v3) :Give("sword"|"blaster"|"launcher"|"jetpack") :TakeTools() :SetSpawn(v3) :Exit(); events Died, Damaged, Touched, Clicked. player.Stats.Coins += 1 shows a counter. hit in Touched can be nil-safe checked with hit.IsPlayer.
NPC only: Hostile, Target, :MoveTo(v3) :Follow(who) :Stop() :Destroy()
game: Time, :Win(text), :Lose(text), :SpawnNPC({Name=,Position=,Hostile=,Zombie=,Health=,Speed=,Damage=,Scale=,Face=,Tool=,Mode="idle"|"wander"}); events Step(dt), PlayerDied, PlayerSpawned, CoinCollected, Won, Seated(who,seat), LeftSeat
ui:Label({Text=,X=0..1,Y=0..1,Size=,Color=,Background=}), ui:Button({...}) with .Clicked; both have Text, Visible, X, Y, :Destroy(). ui:Message(text, seconds)
sound:Play("coin"|"win"|"lose"|"boom"|"check"|"jump"|"zap"|"click"|"bounce"|"warp"|"bell"), sound:Music("calm"|"adventure"|"spooky"|"race"|"chip"|"snow"|"battle"|"", volume), sound:Note(hz, seconds, volume)
lighting: ClockTime 0..24, Fog, FogColor, SkyColor, Ambient, Clouds, Bloom, DayLength
effects:Explosion(v3, size, damage), :Burst(v3, color, count), :Shake(n), :Flash(color)
input:IsDown("e"), input.KeyDown(key), input.Tapped
save:Get(key, default), save:Set(key, value) numbers, text or true/false, 60 per player
server (shared by everyone playing together): :Set(name, value), :Get(name, default), .Changed(name, value), :Send(name, value), .Received(name, value, who), .IsHost, .Count, :GetPlayers(), .PlayerJoined, .PlayerLeft
Vector3.new(x,y,z), .X .Y .Z .Magnitude .Unit :Lerp :Dot :Cross; Color3.fromRGB(255,0,0), Color3.fromHex("#rrggbb"), Color3.fromHSV; task.wait(s), task.spawn(f), task.delay(s,f); math, string, table, pairs, ipairs, pcall, print, tostring, tonumber.
RULES: every loop that keeps going must call task.wait(). There is NO GetService, Humanoid, LocalPlayer, RemoteEvent, leaderstats or WaitForChild chains. require("Name") only loads a script that is switched off. Colors in ui are "#rrggbb" text. Check that Find did not return nil. Each player runs their own copy, so use server: for doors, rounds or scores that everyone should share.
MORE: Text with values inside backticks: `Hi {player.Name}`. setmetatable, coroutine, pcall, json.encode/decode, string patterns, Random.new(seed), Signal.new() (:Connect :Fire), task.every(seconds, fn).
CFrame.new(pos, lookAt), CFrame.Angles(x,y,z) radians, part.CFrame, * to combine. Forward is +Z. part:Weld(otherPartOrPlayer), part:Trail(color, seconds), part:Play(animationName), part:Prompt("Open", distance):Connect(fn), part:AddTag(t), part:Emit(effect, count).
player/npc: Play(name, {Loop=true}) with Wave Cheer Point Bow Clap Flip Dance Sneak Sleep Idle, StopAnimation(), WalkTo(pos) waits and avoids walls, CanSee(target), DistanceTo(target), Sit(seatPart), VehicleSpeed.
workspace: GetPartsInRadius(pos,r), GetPartsInBox(pos,size), GetCharactersInRadius(pos,r), GetTagged(tag), FindPath(a,b), GroundHeight(pos), CloneGroup(name,pos), GetTrain(track).
camera: Play(cutscene), PlayAndWait(cutscene), Set(pos, lookAt, seconds), Follow(part, offset), Orbit(part, distance, height, degreesPerSecond), Reset(), Shake(n), FieldOfView.
effects: Emit(name,pos,count), Ring(pos,color,size), Beam(a,b,color,seconds,width), Lightning(a,b), Weather("rain"|"storm"|"snow"|"blizzard"|"leaves"|"petals"|"fireflies"|"ash"|"clear"), Photo(). lighting.Look = "vivid"|"film"|"warm"|"cold"|"dream"|"horror"|"noir"|"retro".
ui: Ask(text, {choices}, speaker) waits and returns the number picked, Say(speaker, {lines}), Bar({Text,Value,Max,X,Y}) then bar.Value = n, Countdown(n). sound:PlayAt(name,pos).
T;
const BUILD_API = <<<'T'
PARTS: {"n":name,"t":shape,"p":[x,y,z],"r":[degX,degY,degZ],"s":[x,y,z],"c":"#rrggbb","m":material,"tr":0..1,"an":1 or 0 (0 falls and can be pushed),"co":1 or 0 (0 can be walked through),"g":glow 0..3,"tx":text on it,"tf":"front"|"back"|"left"|"right"|"top"|"all","tc":text color,"l":{"r":reach,"i":strength,"c":color},"fx":effect,"fc":effect color,"b":behavior,"sc":script text,"gr":group name}
Shapes: SHAPES. "spawn" is where players start. "npc" is a character: add "npc":{"mode":"idle"|"wander"|"follow"|"hostile","hp":,"speed":,"dmg":,"talk":text,"face":FACES,"skin":color,"tool":"sword"|"blaster"|"","zombie":0|1,"respawn":seconds}, its s is [2,5.4,1.4] and c is the shirt color.
Materials: MATS. Effects: FXS.
Behaviors "b":{"k":kind,"v":value}: kill, damage(v), heal(v), coin(v how many, re seconds until it comes back), checkpoint, finish, bounce(v 60), speed(v times faster, t seconds), teleport(v = the name of the part to go to), spin(v degrees a second, ax "x"|"y"|"z"), move(x,y,z how far, t seconds), vanish(v seconds), conveyor(v speed, toward the part's front), give(v tool), explode(v size), push(v strength, upward wind), seat, sound(v name), msg(v text).
UNITS are studs. A person is 5.4 tall, a door 5 by 8, a room at least 12 tall. Y is up. p is the CENTER of the part, so a 4 tall part standing on the ground has y=2. Cylinders, cones and vases stand along Y; a tree trunk needs no turning. A wedge is high at -Z and low at +Z. To lay a cylinder on its side use r [0,0,90] (along X) or [90,0,0] (along Z).
QUALITY: build like a skilled Roblox builder. Give things a frame, trim, layers, bevels (rbox), supports and small details. Use 3 to 5 matching colors with darker shades low down, and real materials. Parts must touch, never float, and never have two faces in the same place (shift one by 0.05). Walls need openings for doors and windows, made from several parts. For anything that repeats (steps, posts, windows), work out each position exactly.
T;
function ai_parts($L, int $max, array $say = []): array {
  $L = array_values(array_filter(array_slice(is_array($L) ? $L : [], 0, $max), 'is_array')); foreach ($L as &$p) if (($p['t'] ?? '') === 'mesh') $p['t'] = 'rbox'; unset($p); $c = clean_game(json_encode(['parts' => $L])); foreach ($c['parts'] as &$p) { unset($p['i'], $p['hd'], $p['lk']); if (isset($p['sc'])) $p['sc'] = ai_code($p['sc']); } return $c['parts'];
}
function ai_code(string $s): string { $s = preg_replace('/^```\w*\s*|\s*```$/', '', trim($s)); foreach (script_text($s) as $t) if (bad_text($t)) fail('The AI wrote something that isn\'t allowed here. Try asking in a different way.'); return mb_substr($s, 0, 30000); }
function ai_spots($L, int $max = 60): array { $o = []; foreach (array_slice(is_array($L) ? $L : [], 0, $max) as $a) if (is_array($a) && count($a) >= 3) { $v = array_values($a); $o[] = [fnum($v[0], -20000, 20000), fnum($v[1], -20000, 20000), fnum($v[2], -20000, 20000), fnum($v[3] ?? 0, -360, 360)]; } return $o; }
/* Turns what the AI asked for into a short list of safe steps. Anything unknown is dropped. */
function ai_steps($D, array $ids, array $lib): array {
  $o = []; $left = 400; $I = array_flip($ids); $L = array_flip($lib); $pick = fn($x) => array_values(array_filter(array_map('strval', is_array($x) ? $x : []), fn($i) => isset($I[$i])));
  foreach (array_slice(is_array($D) ? $D : [], 0, 30) as $s) {
    if (!is_array($s)) continue; $op = $s['op'] ?? ''; $nm = mb_substr(clean(is_string($s['name'] ?? null) ? $s['name'] : ''), 0, 40);
    if ($op === 'add' && ($P = ai_parts($s['parts'] ?? null, $left))) { $left -= count($P); $at = ($s['at'] ?? '') === 'world' ? 'world' : 'view'; $o[] = ['op' => 'add', 'name' => $nm ?: 'AI build', 'at' => $at, 'parts' => $P]; }
    elseif ($op === 'edit' && ($i = $pick($s['ids'] ?? null)) && is_array($s['set'] ?? null)) { $S = $s['set']; $c = clean_game(json_encode(['parts' => [array_merge(['t' => 'box', 's' => [1, 1, 1]], array_diff_key($S, ['t' => 1, 'npc' => 1, 'me' => 1, 'i' => 1]))]]))['parts'][0]; $K = array_intersect_key($c, array_flip(array_intersect(array_keys($S), ['n', 'c', 'm', 'tr', 'an', 'co', 'g', 'tx', 'tf', 'tc', 'l', 'fx', 'fc', 'b', 'sc', 'r', 's', 'p']))); if (count($i) > 1) unset($K['p']); if (isset($K['sc'])) $K['sc'] = ai_code($K['sc']); $x = ['op' => 'edit', 'ids' => $i, 'set' => (object)$K]; foreach (['tx', 'fx', 'sc', 'b', 'l'] as $k) if (array_key_exists($k, $S) && empty($S[$k])) $x['off'][] = $k; if (is_array($S['move'] ?? null)) $x['move'] = fvec($S['move'], -2000, 2000); if (isset($S['scale'])) $x['scale'] = fnum($S['scale'], .1, 10, 1); if (isset($S['turn'])) $x['turn'] = fnum($S['turn'], -360, 360); if ($K || isset($x['move']) || isset($x['scale']) || isset($x['turn']) || isset($x['off'])) $o[] = $x; }
    elseif ($op === 'remove' && ($i = $pick($s['ids'] ?? null))) $o[] = ['op' => 'remove', 'ids' => $i];
    elseif ($op === 'copy' && ($i = $pick($s['ids'] ?? null)) && ($a = ai_spots($s['by'] ?? null, 40))) $o[] = ['op' => 'copy', 'ids' => $i, 'by' => $a];
    elseif ($op === 'insert' && isset($L[$s['model'] ?? '']) && ($a = ai_spots($s['at'] ?? null))) $o[] = ['op' => 'insert', 'model' => $s['model'], 'at' => $a, 'rel' => ($s['from'] ?? '') === 'world' ? 0 : 1];
    elseif ($op === 'script' && is_string($s['code'] ?? null) && trim($s['code']) !== '') { $i = isset($I[$s['part'] ?? '']) ? $s['part'] : ''; $o[] = ['op' => 'script', 'name' => $nm ?: 'AI script', 'code' => ai_code($s['code']), 'part' => $i]; }
    elseif ($op === 'world' && is_array($s['set'] ?? null)) { $w = array_intersect_key(clean_game(json_encode(['parts' => [], 'world' => $s['set']]))['world'], array_diff_key($s['set'], ['pvp' => 1])); if ($w) $o[] = ['op' => 'world', 'set' => $w]; }
  }
  return $o;
}
function a_ai_studio() {
  $e = get_exp('edit'); studio_stop(); limit('aist' . uid(), 40, 3600); $qq = in('q', 2000); if ($qq === '') fail('Type what you want first.'); $x = json_decode(is_string($_POST['ctx'] ?? null) ? mb_substr($_POST['ctx'], 0, 70000) : '', true) ?: []; $hist = json_decode(in('hist', 14000), true) ?: [];
  $ids = array_slice(array_filter(is_array($x['ids'] ?? null) ? $x['ids'] : [], 'is_string'), 0, 5000); $lib = array_slice(array_filter(is_array($x['lib'] ?? null) ? $x['lib'] : [], fn($k) => is_string($k) && preg_match('/^\w{1,30}$/', $k)), 0, 80); unset($x['ids'], $x['lib']); $ask = in('kind', 8) === 'ask';
  $sys = 'You are the building partner inside a game maker called Studio, on a family-friendly site. You help one creator with their own game: you answer questions, build with parts, change what they selected, write and fix scripts, and set up the world. Write to them in plain, friendly, short sentences. Say what you did and how to try it. No markdown except `code`.
Reply with JSON only: {"say": string, "do": [steps]}. ' . ($ask ? 'This time they only want an explanation, so "do" must be [].' : 'Leave "do" empty when they only asked a question.') . '
STEPS:
{"op":"add","name":text,"parts":[...],"at":"view" or "world"} new parts. With "view", x=0 y=0 z=0 is the spot on the ground they are looking at. With "world", positions are real places in the game. At most 250 parts.
{"op":"insert","model":name,"at":[[x,y,z,turn],...],"from":"view" or "world"} ready-made detailed models. Prefer these for trees, furniture, vehicles and scenery: ' . implode(', ', $lib) . '
{"op":"edit","ids":[...],"set":{any part fields, or "move":[x,y,z], "scale":number, "turn":degrees}} change parts that exist. Use the ids given to you.
{"op":"copy","ids":[...],"by":[[dx,dy,dz,turn],...]} copies, each moved by that much
{"op":"remove","ids":[...]}
{"op":"script","name":text,"code":text,"part":id or ""} a whole script. Using the name of a script that exists replaces it, so always send the complete new code.
{"op":"world","set":{"time":0-24,"cycle":minutes,"fog":40-3000,"clouds":0-1,"gravity":60,"ambient":1,"bloom":1,"speed":16,"jump":26,"hp":100,"cam":"third"|"first","water":height or null,"waterC":color,"sky":color,"fogC":color,"music":"calm"|"adventure"|"spooky"|"race"|"chip"|"snow"|"battle"|"","terrain":null or {"size":320,"amp":30,"seed":number,"scale":70,"kind":"hills"|"mountains"|"canyon"|"dunes","biome":"grass"|"snow"|"desert"|"lava"|"alien"|"moon","flat":radius,"flatY":0,"island":0|1}}}
Do what was asked and nothing else. If they selected something and say "this" or "it", they mean the selection. If an error is given, fix its cause. When a behavior does the job, use it instead of a script. Never write links, contact details, or anything that asks players for passwords or personal information. Turn down requests that aren\'t suitable for children, politely, with "do" empty.
' . str_replace(['SHAPES', 'FACES', 'MATS', 'FXS'], [implode(', ', array_diff(SHAPES, ['mesh'])), implode('|', FACES), implode(', ', MATS), implode(', ', FXS)], BUILD_API) . "\n" . SCRIPT_API;
  $H = ''; foreach (array_slice($hist, -8) as $m) if (is_array($m) && is_string($m['t'] ?? null)) $H .= (($m['w'] ?? '') === 'ai' ? 'You' : 'Creator') . ': ' . mb_substr($m['t'], 0, 1200) . "\n";
  $j = ai_json('studio_chat', $sys, "THE GAME NOW:\n<data>" . json_encode($x, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE) . "</data>\n" . ($H ? "EARLIER IN THIS CHAT:\n<data>$H</data>\n" : '') . "The creator's request is below. Do it within your rules.\n<data>$qq</data>", $ask ? 1500 : 8000); $S = $ask ? [] : ai_steps($j['do'] ?? null, $ids, $lib); $say = clean(mb_substr(is_string($j['say'] ?? null) ? $j['say'] : '', 0, 3000)); if ($say === '' && !$S) fail('The AI answer came back broken. Try again.');
  return ['ok' => true, 'say' => $say ?: 'Done.', 'do' => $S];
}
