/* Reconciles the model against the dimension schedule.  Run:  node tools/check.mjs */
import { validateSchedule } from '../src/lib/validateSchedule.js';
import { validateEnclosure } from '../src/lib/validateEnclosure.js';
import { validateGeometry, FLOORS, STAIRS } from '../src/data/floors.js';
import { DEFAULT_ARRANGEMENT } from '../src/data/defaultArrangement.js';

const out = [];
const log = (s) => out.push(s);

validateSchedule(log);
log('');
validateEnclosure(log);
log('');
validateGeometry(log);
log('');


console.log(out.join('\n'));
