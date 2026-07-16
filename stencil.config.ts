import { Config } from '@stencil/core';

export const config: Config = {
  namespace: 'repro',
  // 🔴 THE BUG IS TOGGLED HERE.
  // 'immediate': a state write during render() re-enters render() synchronously and
  //   unbounded (the isQueuedForUpdate guard is inert because both its set and clear
  //   are gated on BUILD.taskQueue, which is false in immediate mode).
  // 'async'    : the exact same component renders twice. Flip this value to see the fix.
  taskQueue: 'immediate',
  outputTargets: [{ type: 'www', serviceWorker: null }],
};
