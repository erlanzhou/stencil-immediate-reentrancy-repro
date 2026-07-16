# Stencil `taskQueue: 'immediate'` render-reentrancy repro

Minimal reproduction for: **`taskQueue: 'immediate'` disables the `isQueuedForUpdate`
render reentrancy/dedup guard**, so a state write during `render()` re-enters the
render synchronously and unbounded (and can corrupt an in-flight vdom patch).

## Run

```bash
npm install
npm start        # opens the dev server; check the browser console
```

Or open it in StackBlitz: `https://stackblitz.com/github/<your-user>/<this-repo>`

## What you see

`src/components/repro-cmp/repro-cmp.tsx` sets `@State` during `render()` — the common
"measure the DOM, then set state" pattern (truncation/sizing). `componentDidLoad`
fires **one** external update.

- `taskQueue: 'immediate'` (as configured): the on-screen counter reaches **501**
  (artificially capped) from that single update, and the console logs
  `render() re-entered 501 times from a SINGLE update`.
- Change `taskQueue` to `'async'` in `stencil.config.ts`, rebuild: the counter is **2**.

## Root cause

`src/runtime/update-component.ts`: both the set (`scheduleUpdate`) and clear
(`callRender`) of `HOST_FLAGS.isQueuedForUpdate` are gated on `BUILD.taskQueue`. Under
`immediate` (`BUILD.taskQueue === false`) the flag is never set, so the guard in
`setValue` / `forceUpdate` no longer prevents a synchronous reentrant render. Since
`immediate` also dispatches renders synchronously, an in-render state write recurses.

Related: #6673 patched one entry point (reflected boolean attribute removal) of this
same class of failure.

## Note on the pinned Stencil version

`@stencil/core` is pinned to **4.27.0** — the last release built on pure-JS Rollup 3.
This is only to sidestep the npm/WebContainer native-binary install bug
([npm/cli#4828](https://github.com/npm/cli/issues/4828)): Stencil >= 4.28 pulls
platform-specific `@rollup/rollup-*` binaries that StackBlitz (musl libc) fails to
install. The reentrancy bug itself is **unchanged on the latest 4.x** — the
`taskQueue`-gated `isQueuedForUpdate` logic in `update-component.ts` is identical.
