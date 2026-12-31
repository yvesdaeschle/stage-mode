import type { StageAudio } from './audio';
import { Component, setIcon } from 'obsidian';
import { messages } from './i18n';
import type { ClockMode } from './options';

export interface TimerState {
  elapsed: number;
  running: boolean;
  spent?: Map<string, number>;
}

export interface TimedSection { key: string; seconds: number }

export function timedSection(key: string, heading: string): TimedSection | undefined {
  const match = /\(\s*(\d+(?:[.,]\d+)?)\s*min(?:ute[ns]?)?\.?\s*\)\s*$/i.exec(heading);
  if (!match) return;
  const seconds = Math.round(Number(match[1].replace(',', '.')) * 60);
  if (Number.isSafeInteger(seconds) && seconds > 0) return { key, seconds };
}

export function timer(component: Component, pill: HTMLElement, initialSeconds: number, saved: TimerState | undefined, locked: () => boolean, showSection: () => boolean, warning: number, initialMode: ClockMode = 'timer') {
  let audio: StageAudio | undefined;
  const win = pill.ownerDocument.defaultView ?? window;
  const total = initialSeconds;
  let mode: ClockMode = initialMode;
  let nextTick = 0;
  let elapsed = saved?.elapsed ?? 0;
  let started = saved?.running ? Date.now() : 0;
  const elapsedMs = () => elapsed + (started ? Math.max(0, Date.now() - started) : 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  const format = (seconds: number) => {
    const abs = Math.abs(seconds);
    return (seconds < 0 ? '-' : '') + pad(Math.floor(abs / 60)) + ':' + pad(abs % 60);
  };
  // Section time is a portion of the main timer. A pause or a closed session
  // therefore consumes no time, and returning to a section restores its balance.
  const spent = new Map(saved?.spent);
  let current: TimedSection | undefined;
  let entered = elapsed;
  const used = (ms: number) => current ? (spent.get(current.key) ?? 0) + Math.max(0, ms - entered) : 0;
  function resetTimer(run = false) {
    audio?.finish();
    entered = elapsed = 0;
    spent.clear();
    started = run ? Date.now() : 0;
    paint();
  }
  const icon = pill.createSpan();
  icon.setAttribute('aria-hidden', 'true');
  const digits = pill.createSpan();
  digits.setAttribute('aria-hidden', 'true');
  // Accessible name lives in hidden text, not aria-label: Obsidian shows the
  // latter as a hover tooltip, and this label changes every second.
  const labelSpan = pill.createSpan({ cls: 'sm-sr-only' });
  labelSpan.id = 'sm-clock-label';
  pill.setAttribute('aria-labelledby', labelSpan.id);
  pill.removeAttribute('aria-label');
  const section = pill.createSpan({ cls: 'sm-section-time', attr: { 'aria-hidden': 'true' } });
  let iconName: string | undefined;
  function paint() {
    const ms = elapsedMs();
    win.clearTimeout(nextTick);
    nextTick = 0;
    pill.classList.toggle('is-time', mode === 'time');
    section.hidden = !current || mode !== 'timer' || !showSection();
    if (mode === 'off') {
      pill.classList.remove('is-warning', 'is-overtime');
      return;
    }
    if (mode === 'time') {
      const now = new Date();
      const time = pad(now.getHours()) + ':' + pad(now.getMinutes());
      const delay = 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50;
      nextTick = win.setTimeout(paint, Math.max(50, delay));
      pill.classList.remove('is-warning', 'is-overtime');
      if (iconName !== 'clock') {
        iconName = 'clock';
        setIcon(icon, iconName);
      }
      if (digits.textContent !== time) digits.textContent = time;
      const label = messages().clockCurrentTimePrefix + time;
      if (labelSpan.textContent !== label) labelSpan.textContent = label;
      return;
    }
    const t = messages();
    let delay = 1000 - ms % 1000;
    if (current && !section.hidden) {
      const elapsedHere = used(ms);
      delay = Math.min(delay, 1000 - elapsedHere % 1000);
      const remaining = current.seconds - Math.floor(elapsedHere / 1000);
      const text = t.section + ' ' + format(remaining);
      section.classList.toggle('is-over', remaining <= 0);
      if (section.textContent !== text) section.textContent = text;
    }
    if (started) nextTick = win.setTimeout(paint, Math.max(50, delay));
    const seconds = Math.floor(ms / 1000);
    const countdown = total > 0;
    const time = countdown ? total - seconds : seconds;
    pill.classList.toggle('is-warning', countdown && time <= warning && time > 0);
    pill.classList.toggle('is-overtime', countdown && time <= 0);
    const nextIcon = started ? 'pause' : 'play';
    if (iconName !== nextIcon) {
      iconName = nextIcon;
      setIcon(icon, nextIcon);
    }
    const display = format(time);
    if (digits.textContent !== display) digits.textContent = display;
    const label = (audio?.enabled ? t.recording + ' · ' : '') + display + (started ? t.clockPause : t.clockStart)
      + (section.hidden ? '' : ' · ' + section.textContent) + (locked() ? '' : t.clockResetHint);
    if (labelSpan.textContent !== label) labelSpan.textContent = label;
  }
  let hold = 0, reset = false;
  function cancelHold() {
    win.clearTimeout(hold);
    hold = 0;
  }
  component.registerDomEvent(pill, 'pointerdown', e => {
    if (mode !== 'timer' || !e.isPrimary || e.button !== 0) return;
    cancelHold();
    reset = false;
    hold = win.setTimeout(() => {
      reset = true;
      if (mode !== 'timer' || locked()) return;
      resetTimer();
    }, 800);
  });
  component.registerDomEvent(pill, 'pointerup', cancelHold);
  // Touch can fire pointerleave between pointerup and click. Keep a completed
  // hold consumed until that click or the next pointerdown.
  component.registerDomEvent(pill, 'pointerleave', cancelHold);
  component.registerDomEvent(pill, 'pointercancel', () => { cancelHold(); reset = false; });
  component.registerDomEvent(pill, 'contextmenu', e => e.preventDefault());
  component.registerDomEvent(win, 'blur', () => { cancelHold(); reset = false; });
  component.registerDomEvent(pill.ownerDocument, 'visibilitychange', () => {
    if (mode !== 'off' && !pill.ownerDocument.hidden) paint();
  });
  component.register(cancelHold);
  component.registerDomEvent(pill, 'click', e => {
    if (mode !== 'timer') return;
    // Releasing a long press also produces a click.
    if (reset && e.detail > 0) {
      reset = false;
      return;
    }
    if (audio?.enabled) {
      if (!started) {
        void audio.start(() => { started = Date.now(); paint(); });
        return;
      }
      audio.pause();
    }
    elapsed = elapsedMs();
    started = started ? 0 : Date.now();
    paint();
  });
  paint();
  component.register(() => win.clearTimeout(nextTick));
  return {
    bindAudio: (controller: StageAudio) => { audio = controller; paint(); },
    read: (): TimerState => {
      const ms = elapsedMs();
      const snapshot = new Map(spent);
      if (current) snapshot.set(current.key, used(ms));
      return { elapsed: ms, running: !!started, spent: snapshot };
    },
    setSection: (next?: TimedSection) => {
      if (current?.key === next?.key && current?.seconds === next?.seconds) return;
      const ms = elapsedMs();
      if (current) spent.set(current.key, used(ms));
      current = next;
      entered = ms;
      paint();
    },
    reset: resetTimer,
    stop: () => { elapsed = elapsedMs(); started = 0; paint(); return elapsed; },
    refresh: () => { paint(); },
    setMode: (next: ClockMode) => {
      if (next === mode) return;
      mode = next;
      cancelHold();
      reset = false;
      paint();
    }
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
  component.registerDomEvent(doc, 'visibilitychange', () => { void acquire(); });
  component.register(() => {
    closed = true;
    void lock?.release().catch(() => {});
  });
  void acquire();
}
