// Your best efforts, kept in the journal so friends can try to beat them.
import { money, ounces } from './money.js';
export const RECORDS = [
  { id: 'gold', name: 'Gold found', say: ounces },
  { id: 'leap', name: 'Longest jump from the rope swing', say: (n) => `${n} metres` },
  { id: 'bounces', name: 'Most bounces on a tent', say: String },
  { id: 'rhythm', name: 'Shovelfuls in rhythm', say: String },
  { id: 'streak', name: 'Perfect buckets in a row', say: String },
  { id: 'notes', name: 'Notes in a row by the campfire', say: String },
  { id: 'coach', name: 'Best pay for driving the coach', say: money },
];
export const records = (s) => RECORDS.map((r) => ({ ...r, best: r.id === 'gold' ? s.found : s.records[r.id] ?? 0 })).filter((r) => r.best).map((r) => [r.name, r.say(r.best)]);
