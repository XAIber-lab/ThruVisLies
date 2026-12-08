// Minimal publish/subscribe bus, so views can signal user actions without importing each other.
//
// Events used by the app:
//   item:select        (itemId)  an item was clicked in the plot or the list
//   selection:change   ()        the brushed or searched selection changed
//   controls:data      ()        dataset, experiment or key changed: reload data
//   controls:view      ()        color or filter changed: re-render only
//   controls:mode      ()        plot mode changed: reset the selection and re-render
//   theme:change       ()        light/dark theme toggled

const listeners = new Map();

export function on(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
}

export function emit(event, ...args) {
  listeners.get(event)?.forEach(handler => handler(...args));
}
