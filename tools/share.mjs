// Makes the pictures that a chat shows beside a link: assets/share/ for each model and each ensemble, in the technique of its time, for some players of the scene How to play, and for each region of the map, and assets/periods.jpg for the README. Make them again when a drawing or a style has changed.
// usage: node tools/share.mjs            all of them, about 20 minutes on a computer without a graphics card
//        node tools/share.mjs violin     only the pictures of these ids; play-violin is the player, and periods is the one for the README
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { AGES, eraOf } from '../src/core/ages.js'; import { FOLDER } from '../src/core/pages.js'; import { REGIONS } from '../src/core/world.js'; import { scenes } from '../src/scenes/index.js'; import { ensembles, models, root } from './data.mjs';
const only = process.argv.slice(2), wanted = id => !only.length || only.includes(id), style = era => AGES[era - 1].style, DIR = 'assets/share';
const PLAYERS = ['violin', 'cello', 'classical-guitar', 'flute', 'trumpet', 'grand-piano', 'drum-kit', 'soprano']; // the other guides show the violin in a chat
const all = [...models.map(m => ['workshop', m.id, m.era, '&explode=.7']), ...ensembles.items.map(e => ['stage', e.id, eraOf(e.year), '']), ...REGIONS.map(r => ['world', r.id, 0, ''])].map(([scene, id, era, more]) => [id, `${FOLDER[scene]}-${id}.jpg`, `scene=${scene}&arg=${id}&style=${era ? style(era) : scenes.find(s => s.id === scene).suits}${more}`]).concat(PLAYERS.map(id => [`play-${id}`, `${FOLDER.play}-${id}.jpg`, `scene=play&arg=${id}&style=poster`])), list = all.filter(([id]) => wanted(id));
const strange = only.filter(id => id !== 'periods' && !all.some(a => a[0] === id)); if (strange.length) { console.error(`No model, no ensemble and no region has this id: ${strange.join(', ')}`); process.exit(1); }
/** Two jobs side by side: the browser has no room for more. */
const shoot = (dir, size, some) => new Promise((done, fail) => { if (!some.length) return done(); const p = spawn(process.execPath, ['tools/cam.mjs', dir, ...some.flatMap(([, name, q]) => [name, `${q}&ui=0&labels=0`])], { cwd: root, stdio: 'inherit', env: { ...process.env, SIZE: size, PX: '3e6', EVAL: '', LIVE: '', JS_ONLY: '' } }); p.on('exit', code => (code ? fail(new Error('a picture is missing')) : done())); });
await Promise.all([0, 1].map(k => shoot(DIR, '1200x630', list.filter((_, i) => i % 2 === k))));
if (wanted('periods')) await shoot('assets', '1200x630', [['periods', 'periods.jpg', 'scene=field&style=ages']]);
console.log(`${fs.readdirSync(path.join(root, DIR)).length} pictures in ${DIR}/`);
