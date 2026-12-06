/*
 * "Stage" = is the current page actually visible yet?
 * Hidden while the first-visit loader runs and while the page curtain covers the screen.
 * Entrance animations wait for it so they never play behind a cover.
 */
type Cb = () => void;

let visible = !document.documentElement.classList.contains('has-loader');
let waiters: Cb[] = [];

export function whenVisible(cb: Cb): () => void {
  if (visible) {
    cb();
    return () => {};
  }
  waiters.push(cb);
  return () => {
    waiters = waiters.filter((w) => w !== cb);
  };
}

export function hideStage() {
  visible = false;
}

export function showStage() {
  if (visible) return;
  visible = true;
  const run = waiters;
  waiters = [];
  run.forEach((cb) => cb());
}

export const stageVisible = () => visible;
