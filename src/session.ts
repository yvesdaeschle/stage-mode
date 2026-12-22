import { Component, setIcon } from 'obsidian';

export interface TimerState { elapsed: number; running: boolean }

export function timer(component: Component, pill: HTMLElement, duration: unknown, saved: TimerState | undefined, locked: () => boolean, tick: (ms: number) => void, warning: number) {
  const win = pill.ownerDocument.defaultView!;
  const minutes = typeof duration === 'string' ? Number(duration) : duration;
  let total = typeof minutes === 'number' ? Math.round(minutes * 60) : 0;
  if (!Number.isFinite(total) || total < 0) total = 0;
  let elapsed = saved?.elapsed ?? 0;
  let started = saved?.running ? Date.now() : 0;
  const elapsedMs = () => elapsed + (started ? Date.now() - started : 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  const icon = pill.createSpan();
  icon.setAttribute('aria-hidden', 'true');
  const digits = pill.createSpan();
  let running: boolean | undefined;
  function paint() {
    const ms = elapsedMs();
    tick(ms);
    const seconds = Math.floor(ms / 1000);
    const countdown = total > 0;
    const time = countdown ? total - seconds : seconds;
    const abs = Math.abs(time);
    pill.classList.toggle('is-warning', countdown && time <= warning && time > 0);
    pill.classList.toggle('is-overtime', countdown && time <= 0);
    if (running !== !!started) {
      running = !!started;
      setIcon(icon, running ? 'pause' : 'play');
    }
    const display = (time < 0 ? '-' : '') +
      pad(Math.floor(abs / 60)) + ':' + pad(abs % 60);
    if (digits.textContent !== display) digits.textContent = display;
    const label = display + (running ? ' pausieren' : ' starten');
    if (pill.getAttribute('aria-label') !== label) pill.setAttribute('aria-label', label);
  }
  let hold = 0, reset = false;
  function cancelHold() {
    win.clearTimeout(hold);
    hold = 0;
  }
  component.registerDomEvent(pill, 'pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelHold();
    reset = false;
    hold = win.setTimeout(() => {
      reset = true;
      if (locked()) return;
      started = elapsed = 0;
      paint();
    }, 800);
  });
  for (const event of ['pointerup', 'pointercancel', 'pointerleave'] as const)
    component.registerDomEvent(pill, event, cancelHold);
  component.registerDomEvent(pill, 'contextmenu', e => e.preventDefault());
  component.registerDomEvent(win, 'blur', cancelHold);
  component.register(cancelHold);
  pill.onclick = e => {
    // Releasing a long press also produces a click.
    if (reset && e.detail > 0) {
      reset = false;
      return;
    }
    elapsed = elapsedMs();
    started = started ? 0 : Date.now();
    paint();
  };
  paint();
  const id = win.setInterval(paint, 200);
  component.register(() => win.clearInterval(id));
  return {
    read: (): TimerState => ({ elapsed: elapsedMs(), running: !!started }),
    duration: (seconds: number) => { total = seconds; paint(); },
    reset: (run = false) => { elapsed = 0; started = run ? Date.now() : 0; paint(); },
    stop: () => { elapsed = elapsedMs(); started = 0; paint(); return elapsed; }
  };
}

export function keepAwake(component: Component, doc: Document) {
  let lock: WakeLockSentinel | undefined;
  let closed = false, pending = false;
  async function acquire() {
    if (closed || doc.hidden || pending || (lock && !lock.released)) return;
    pending = true;
    try {
      lock = await doc.defaultView?.navigator.wakeLock?.request('screen');
      if (closed) await lock?.release();
    } catch { /* Optional on iPadOS and in embedded browsers. */ }
    finally { pending = false; }
  }
  component.registerDomEvent(doc, 'visibilitychange', acquire);
  component.register(() => {
    closed = true;
    void lock?.release().catch(() => {});
  });
  void acquire();
}
