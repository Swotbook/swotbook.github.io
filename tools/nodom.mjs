/* Just enough of a browser for the app's code to load without one, so the tools here can use its data. Nothing is drawn or saved. */
const none = () => {}, kept = new Map(), store = {getItem:k => kept.get(k) ?? null, setItem:(k, v) => kept.set(k, String(v)), removeItem:k => kept.delete(k)};
/* stands in for any part of the page: whatever's asked of it, it gives back another one */
const part = () => new Proxy(none, {get:(_, k) => k === Symbol.toPrimitive ? () => '' : k === 'classList' ? {add:none, remove:none, toggle:none, contains:() => false} : k === 'dataset' || k === 'style' ? {setProperty:none} : k === 'children' || k === 'childNodes' ? [] : part(), apply:() => part(), set:() => true});
const watcher = class { observe() {} disconnect() {} };
Object.assign(globalThis, {window:globalThis, localStorage:store, sessionStorage:store, matchMedia:() => ({matches:false, addEventListener:none}), addEventListener:none, removeEventListener:none, requestAnimationFrame:none, getComputedStyle:() => ({getPropertyValue:() => ''}),
  location:{hash:'', hostname:'', pathname:'/', origin:'', href:''}, MutationObserver:watcher, ResizeObserver:watcher, IntersectionObserver:watcher,
  document:{documentElement:part(), body:part(), head:part(), hidden:false, fonts:{ready:Promise.resolve()}, addEventListener:none, removeEventListener:none, dispatchEvent:none, getElementById:() => null, querySelector:() => null, querySelectorAll:() => [], createElement:part, createElementNS:part}});
