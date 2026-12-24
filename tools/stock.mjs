/* Lists everything Studio comes with, so the automatic checks don't treat built-in models as copies. Run: node tools/stock.mjs | php tools/stock.php */
import { createRequire } from 'module'; import { MODELS } from '../engine/models.js'; import { TEMPLATES, PREFAB } from '../engine/prefabs.js'; import { meshesFor } from '../engine/mesh.js';
const o = []; for (const k in TEMPLATES) { const d = TEMPLATES[k](); o.push({ parts: d.parts, scripts: d.scripts || [], meshes: meshesFor(d.parts) }); }
for (const k in PREFAB) { const p = PREFAB[k](0, 0, 0); o.push({ parts: p, meshes: meshesFor(p) }); } for (const k in MODELS) { const p = MODELS[k][2](); o.push({ parts: p, meshes: meshesFor(p) }); }
process.stdout.write(JSON.stringify(o));
