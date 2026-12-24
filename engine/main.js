import * as math from './math.js'; import { Renderer, MATS, SHAPES } from './gl.js'; import { Session, AvatarView, paint, esc, store, el } from './play.js'; import { World, BEH, DEF_WORLD, Part, rayPart, terrainMesh, defPart, height, BIOME } from './world.js'; import { im } from './gl.js'; import { viewRay, partText } from './play.js'; import { Avatar } from './avatar.js'; import { TEMPLATES, PREFAB, npc as mkNpc } from './prefabs.js'; import { FACES, faceCanvas } from './avatar.js'; import { parse } from './lang.js'; import { sfx } from './sound.js';
window.MK = { math, Renderer, MATS, SHAPES, Session, AvatarView, paint, esc, store, el, World, BEH, DEF_WORLD, TEMPLATES, PREFAB, FACES, faceCanvas, parse, sfx, Part, rayPart, terrainMesh, defPart, height, BIOME, im, viewRay, partText, Avatar, mkNpc, version: '1.0' };

import * as mesh from './mesh.js'; import { MODELS, model, place } from './models.js'; import { FX, tedit, tstore, TN } from './world.js'; import { TUNES, music, musicOff } from './sound.js'; import { SHEET, FACEMAP, clothReady, clothImage } from './avatar.js';
Object.assign(window.MK, { mesh, MODELS, model, place, FX, tedit, tstore, TN, TUNES, music, musicOff, SHEET, FACEMAP, clothReady, clothImage, version: '2.0' });
import { partsThumb } from './play.js'; window.MK.partsThumb = (L, s, y) => partsThumb(L, s, y, Part);
import { Net, Watch, relay } from './net.js'; Object.assign(window.MK, { Net, Watch, relay });
import { tryGame } from './try.js'; import { snd } from './sound.js'; Object.assign(window.MK, { tryGame, snd });
