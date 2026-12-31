/* The build mark: when this copy of the game was put up, and whether a newer one has come out since the page loaded.
   Nothing is bumped by hand. GitHub Pages gives every file the time of its deploy, and tools/serve.mjs gives the page
   the time of its newest file, so the date of the page is the date of the build. A page left open keeps the code it
   loaded, which is how a run gets played on an old build without anyone noticing. */
import { S } from '../state.js';
import { toast } from './hud.js';

const at = [...document.querySelectorAll('.build-at')], get = [...document.querySelectorAll('.build-get')];
const here = Date.parse(document.lastModified);    // a server that sends no date leaves this at the moment of loading: then there is no mark
let known = Date.now() - here > 3000;               // a file saved seconds ago looks the same, until the server is asked and gives its date
const say = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
let asked = 0, newer = false;
function showBuild() {
  for (const p of at) p.textContent = !known ? '' : newer ? `Build ${say(here)}. A newer one is out.` : `Build ${say(here)}`;
  for (const b of get) b.hidden = !newer;
}
async function checkBuild(force = false) {         // asked on the title, on a pause and when a run ends, and no more than once a minute
  if (!newer && (force || !asked || performance.now() - asked >= 60000)) {
    asked = performance.now();
    try {
      const there = Date.parse((await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' })).headers.get('Last-Modified'));
      if (there > 0) { known = true; newer = there > here + 1500; showBuild(); }   // a host that gives no date: no mark
    } catch {}                                     // offline: the mark alone stands
  }
  if (newer && S.mode === 'over') toast('A newer build is out. Reload the page to get it.', 6000);   // the end card is full: say it beside it, before another run starts on the old one
}
for (const b of get) b.addEventListener('click', () => location.reload());   // a paused run is kept, and comes back paused
showBuild();

export { checkBuild };
