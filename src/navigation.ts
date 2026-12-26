import { Scope } from 'obsidian';
import { messages } from './i18n';
import { button } from './preferences';
import type { Stage } from './stage';

export function elementOf(target: EventTarget | null): Element | null {
  const node = target as Node | null;
  if (!node) return null;
  return node.nodeType === 1 ? node as Element : node.parentElement;
}

export function setupOutline(stage: Stage) {
  const { drawer, counter, win, manuscript } = stage;
  const t = messages();
  const head = drawer.createDiv('sm-outline-head');
  const title = head.createDiv({ cls: 'sm-label', text: t.outline });
  title.id = 'sm-drawer-title';
  const jump = head.createDiv('sm-jump');
  jump.createEl('label', { text: t.jump, attr: { for: 'sm-page-number' } });
  const input = jump.createEl('input', { attr: {
    id: 'sm-page-number', type: 'text', inputmode: 'numeric', enterkeyhint: 'go',
    autocomplete: 'off', 'aria-describedby': 'sm-jump-error'
  } });
  const total = jump.createSpan();
  const submit = button(jump, t.jumpSubmit, () => {
    const n = Number(input.value);
    if (!/^\d+$/.test(input.value) || n < 1 || n > manuscript.pages.length) {
      input.setAttribute('aria-invalid', 'true');
      error.textContent = t.pageRange(manuscript.pages.length);
      input.focus();
      input.select();
      return;
    }
    manuscript.go(n - 1);
    stage.panel();
  });
  const error = head.createDiv({ cls: 'sm-jump-error', attr: { id: 'sm-jump-error', role: 'alert' } });
  const entries = drawer.createDiv('sm-entries');
  const clearError = () => { input.removeAttribute('aria-invalid'); error.textContent = ''; };
  input.addEventListener('input', clearError);
  input.addEventListener('blur', () => {
    if (manuscript.pendingLayout && !stage.unloaded) manuscript.reflow();
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit.click(); }
  });

  // Keep the input mounted while a mobile keyboard causes a viewport reflow.
  const focusJump = () => {
    if (!manuscript.groups || stage.active || stage.exiting) return;
    stage.panel(drawer);
    input.focus({ preventScroll: true });
    input.select();
  };
  let hold = 0, consumed = false;
  let origin: PointerEvent | undefined;
  const cancel = () => { win.clearTimeout(hold); hold = 0; };
  stage.register(cancel);
  stage.registerDomEvent(counter, 'contextmenu', e => e.preventDefault());
  stage.registerDomEvent(counter, 'pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    cancel();
    origin = e;
    hold = win.setTimeout(() => {
      consumed = true;
      focusJump();
    }, 600);
  });
  stage.registerDomEvent(counter, 'pointermove', e => {
    if (hold && origin && Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) > 10) cancel();
  });
  for (const event of ['pointerup','pointerleave','pointercancel'] as const)
    stage.registerDomEvent(counter, event, cancel);
  stage.registerDomEvent(win, 'blur', cancel);
  // The drawer makes the counter inert. A synthetic mousedown on the overlay
  // after touchend would blur the input before the click guard below can run.
  stage.registerDomEvent(counter, 'touchend', e => {
    if (!consumed || stage.active !== drawer) return;
    e.preventDefault();
    input.focus({ preventScroll: true });
  }, { passive: false });
  // A touch release can land on the newly opened drawer instead of the counter.
  stage.registerDomEvent(stage.root, 'pointerdown', () => { consumed = false; }, true);
  stage.registerDomEvent(stage.root, 'click', e => {
    if (!consumed || !e.detail) return;
    consumed = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  stage.registerDomEvent(counter, 'keydown', e => {
    if (e.shiftKey && e.key === 'Enter') { e.preventDefault(); focusJump(); }
  });

  return {
    entries,
    get editing() { return stage.doc.activeElement === input; },
    update() {
      total.textContent = '/ ' + manuscript.pages.length;
      input.placeholder = String(manuscript.index + 1);
      submit.disabled = !manuscript.groups;
    },
    reset() {
      clearError();
      input.value = '';
      const current = entries.querySelector<HTMLElement>('[aria-current]');
      if (current) drawer.scrollTop = current.offsetTop - (drawer.clientHeight + head.offsetHeight - current.offsetHeight) / 2;
    }
  };
}

export function bindNavigation(stage: Stage) {
  const scope = new Scope(stage.app.scope);
  scope.register(null, null, e => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.view && e.view !== stage.win)) return;
    if (e.isComposing || e.key === 'Process') return;
    const focused = stage.doc.activeElement as HTMLElement | null;
    if (stage.editor.unsavedDialog) {
      if (e.key === 'Escape' && !e.repeat) { stage.editor.dismissUnsavedDialog(); return false; }
      if (e.key === ' ' && focused?.closest('button')) return;
      if (['Home','End',' ','PageUp','PageDown','ArrowLeft','ArrowRight'].includes(e.key)) return false;
      return;
    }
    if (stage.editor.editingNote) {
      if (e.key === 'Escape' && !e.repeat) { stage.editor.closeNoteEditor(); return false; }
      return;
    }
    if (focused?.matches('textarea')) return;
    // Keep page-turning shortcuts from acting behind an open Aa menu or outline drawer.
    if (stage.active) {
      if (e.key === 'Escape' && !e.repeat) { stage.panel(); return false; }
      return;
    }
    // A focused note box handles Enter/Space itself (opens the popup) instead
    // of turning the page.
    if ((e.key === 'Enter' || e.key === ' ') && focused?.matches('.sm-note')) return;
    if (stage.manuscript.closeReader && ['Home','End'].includes(e.key)) stage.manuscript.closeReader();
    if (e.key === 'Enter' && stage.manuscript.closeReader && !focused?.closest('a,button')) {
      stage.manuscript.closeReader();
      return false;
    }
    if ((e.key === 'Enter' || e.key === ' ') && focused?.matches('.sm-zoom')) {
      const card = focused.closest<HTMLElement>('.sm-bible');
      if (card) stage.manuscript.readCard(card);
      return false;
    }
    switch (e.key) {
      case 'Escape':
        if (e.repeat) return false;
        stage.requestExit();
        break;
      case 'Home': stage.manuscript.go(0); break;
      case 'End': stage.manuscript.go(stage.manuscript.pages.length - 1, Infinity); break;
      case ' ':
        if (stage.root.querySelector('button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible')) return;
        stage.manuscript.step(e.shiftKey ? -1 : 1);
        break;
      case 'PageUp': case 'ArrowLeft': stage.manuscript.step(-1); break;
      case 'PageDown': case 'ArrowRight': stage.manuscript.step(1); break;
      default: return;
    }
    return false;
  });
  stage.app.keymap.pushScope(scope);
  stage.register(() => stage.app.keymap.popScope(scope));
  // Keep Tab inside the open dialog, skipping controls in collapsed details.
  stage.registerDomEvent(stage.root, 'keydown', e => {
    if (e.key !== 'Tab' || e.defaultPrevented) return;
    const dialog = stage.editor.unsavedDialog ?? stage.editor.notePopup ?? stage.active;
    if (!dialog) return;
    const controls = dialog.querySelectorAll<HTMLElement>(
      'input:enabled,textarea:enabled,button:enabled:not(details:not([open]) button),summary');
    const first = controls[0], last = controls[controls.length - 1];
    const focused = stage.doc.activeElement;
    if (focused && dialog.contains(focused) && focused !== dialog && focused !== (e.shiftKey ? first : last)) return;
    e.preventDefault();
    (e.shiftKey ? last : first)?.focus();
  });
  // Keep pointer-activated buttons from acquiring keyboard focus on the next keydown.
  stage.registerDomEvent(stage.root, 'mousedown', e => {
    e.stopPropagation();
    if (elementOf(e.target)?.closest('button.sm-button')) {
      e.preventDefault();
      stage.root.focus({ preventScroll: true });
    }
  });
  for (const type of ['pointerdown', 'mouseup'] as const)
    stage.registerDomEvent(stage.root, type, e => e.stopPropagation());
  stage.registerDomEvent(stage.root, 'touchmove', e => e.stopPropagation(), { passive: true });

  stage.registerDomEvent(stage.root, 'click', e => {
    stage.idle();
    const node = elementOf(e.target);
    if (!stage.active || (node && (stage.active.contains(node) || stage.aa.contains(node) || stage.counter.contains(node)))) return;
    e.preventDefault();
    e.stopPropagation();
    stage.panel();
  }, true);
  stage.registerDomEvent(stage.root, 'click', e => {
    if (!elementOf(e.target)?.closest('a,.internal-link,.external-link')) e.stopPropagation();
  });

  const controls = 'button,input,textarea,select,video,audio,iframe,canvas,summary';
  const interactive = 'a,img,.image-embed,.callout,.internal-link,.sm-note,[role="button"]';
  let swiped = false;
  let preventTouchEnd = false;
  let touchEnded = false;
  let start: PointerEvent | undefined;
  const edgeDirection = (first: PointerEvent, clientX: number, clientY: number, timeStamp: number) => {
    if (stage.active || stage.manuscript.closeReader || elementOf(first.target)?.closest(interactive)) return 0;
    if (Math.hypot(clientX - first.clientX, clientY - first.clientY) >= 10 || timeStamp - first.timeStamp >= 350) return 0;
    const rect = stage.frame.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    return x <= .2 ? -1 : x >= .8 ? 1 : 0;
  };
  stage.registerDomEvent(stage.root, 'touchstart', e => {
    preventTouchEnd = false;
    touchEnded = false;
    e.stopPropagation();
  }, { passive: true });
  stage.registerDomEvent(stage.frame, 'pointerdown', e => {
    stage.idle();
    swiped = false;
    preventTouchEnd = false;
    const target = elementOf(e.target);
    const surface = target?.closest('img,.image-embed,.callout');
    // A gesture that starts while a note is being edited must not turn the page,
    // even if the tap itself blurs the textarea before the pointer is released.
    start = !stage.editor.editingNote && e.isPrimary && e.button === 0 && !target?.closest(controls) &&
      (surface || !target?.closest(interactive)) ? e : undefined;
  }, true);
  const fragmentTarget = (anchor: HTMLAnchorElement): HTMLElement | undefined => {
    if (!stage.manuscript.content) return undefined;
    try {
      const id = decodeURIComponent(anchor.getAttribute('href')!.slice(1));
      if (!id) return undefined;
      // MarkdownRenderer restarts footnote numbering in each manual section.
      const selector = '#' + CSS.escape(id);
      return anchor.closest('.sm-section')?.querySelector<HTMLElement>(selector) ??
        stage.manuscript.content.querySelector<HTMLElement>(selector) ?? undefined;
    } catch { return undefined; }
  };
  // Track swipes before the link lock stops pointerdown on linked images.
  // Resolving fragment links (footnotes) stay allowed while locked: they only navigate within the manuscript.
  for (const event of ['click','auxclick','mousedown','pointerdown'] as const) {
    stage.registerDomEvent(stage.frame, event, e => {
      if (!stage.locked || !stage.prefs.links) return;
      const link = elementOf(e.target)?.closest('a,.internal-link,.external-link');
      if (!link) return;
      if (link.matches('a[href^="#"]') && fragmentTarget(link as HTMLAnchorElement)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  }
  stage.registerDomEvent(stage.frame, 'click', e => {
    if (!swiped || !e.detail) return;
    swiped = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  // Footnote refs/backrefs point at blocks that may be hidden on another page (display:none),
  // so the browser's fragment jump silently does nothing. Turn the page first, then scroll.
  stage.registerDomEvent(stage.frame, 'click', e => {
    if (stage.manuscript.closeReader || !stage.manuscript.content) return;
    const anchor = elementOf(e.target)?.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;
    const target = fragmentTarget(anchor);
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    const page = stage.manuscript.pages.findIndex(item => item.some(block => block.el === target || block.el.contains(target)));
    if (page >= 0 && page !== stage.manuscript.index) stage.manuscript.go(page);
    if (!target.getClientRects().length) return;
    const delta = target.getBoundingClientRect().top - stage.manuscript.content.getBoundingClientRect().top;
    if (delta) stage.manuscript.content.scrollTop += delta - 12;
    stage.manuscript.updateScroll();
  }, true);
  stage.registerDomEvent(stage.frame, 'click', e => {
    const node = elementOf(e.target);
    if (!node || node.closest(controls) || node.closest('a,.internal-link,.external-link')) return;
    const title = node.closest('.sm-zoom');
    if (!stage.manuscript.closeReader && !title) return;
    e.stopPropagation();
    e.preventDefault();
    if (stage.manuscript.closeReader) stage.manuscript.closeReader();
    else {
      const card = title!.closest<HTMLElement>('.sm-bible');
      if (card) stage.manuscript.readCard(card);
    }
  }, true);
  stage.registerDomEvent(stage.root, 'touchend', e => {
    touchEnded = true;
    e.stopPropagation();
    const touch = e.changedTouches[0];
    if (preventTouchEnd || (start && touch && edgeDirection(start, touch.clientX, touch.clientY, e.timeStamp))) {
      preventTouchEnd = false;
      e.preventDefault();
    }
  }, { passive: false });
  stage.registerDomEvent(stage.win, 'pointercancel', () => {
    start = undefined;
    preventTouchEnd = false;
  });
  const finishPointer = (e: PointerEvent) => {
    const first = start;
    start = undefined;
    if (!first || stage.active || first.pointerId !== e.pointerId) return;
    const dx = e.clientX - first.clientX, dy = e.clientY - first.clientY;
    const hasSelection = !!stage.win.getSelection()?.toString();
    const firstEl = elementOf(first.target);
    const canSwipe = !hasSelection && (e.pointerType !== 'mouse' ||
      !!firstEl?.closest('img,.image-embed,.callout'));
    if (canSwipe && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped = true;
      stage.manuscript.step(dx < 0 ? 1 : -1);
    } else if (!hasSelection && !stage.manuscript.closeReader && !firstEl?.closest(interactive) && Math.hypot(dx, dy) < 10 && e.timeStamp - first.timeStamp < 350) {
      const edge = edgeDirection(first, e.clientX, e.clientY, e.timeStamp);
      if (edge) {
        swiped = true;
        if (e.pointerType === 'touch' && !touchEnded) preventTouchEnd = true;
        return stage.manuscript.step(edge);
      }
      stage.cancelExit();
      stage.zen.hidden = !stage.zen.hidden;
      stage.idle();
    }
  };
  stage.registerDomEvent(stage.root, 'pointerup', e => {
    e.stopPropagation();
    finishPointer(e);
  });
  stage.registerDomEvent(stage.win, 'pointerup', finishPointer);
}
