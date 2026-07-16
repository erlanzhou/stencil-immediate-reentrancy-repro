import { Component, h, Prop, State } from '@stencil/core';

/**
 * Reproduces the taskQueue:'immediate' reentrancy hole.
 *
 * `render()` writes state — the extremely common "measure the DOM, then set state"
 * pattern (text truncation, sizing, etc.). Under taskQueue:'async' the
 * `isQueuedForUpdate` guard coalesces this, so ONE external update == ONE follow-up
 * render. Under taskQueue:'immediate' that guard is inert and scheduleUpdate
 * dispatches synchronously, so the in-render write re-enters render() unbounded.
 */
@Component({ tag: 'repro-cmp', shadow: true })
export class ReproCmp {
  // external re-render trigger (fired once, after the first render)
  @Prop({ mutable: true }) trigger = 0;
  // stands in for a measured value written during render
  @State() measured = 0;

  renders = 0;

  componentDidLoad() {
    // simulate one external update after first paint (a resize, a data change, ...)
    this.trigger++;
  }

  render() {
    this.renders++;

    // Cap the runaway so the tab stays inspectable instead of hard-hanging.
    if (this.renders <= 500) {
      // measure -> setState DURING render
      this.measured++;
    }
    if (this.renders === 501) {
      // eslint-disable-next-line no-console
      console.error(
        `[repro] taskQueue:'immediate' — render() re-entered ${this.renders} times ` +
          `from a SINGLE update (capped). With 'async' this number is 2.`,
      );
    }

    return (
      <div>
        <strong>renders from one update: {this.renders}</strong>
        <div>measured: {this.measured}</div>
        <p>
          Expected (async): 2. Actual (immediate): 501 (capped). Check the console for
          the error line.
        </p>
      </div>
    );
  }
}
