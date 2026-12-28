/* Everything you've saved, as a file you can keep. */
import { S } from './store.js';
import { T0 } from './util.js';
export function saveFile() {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(S)], {type:'application/json'}));
  a.href = url; a.download = `swotbook-${T0()}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
