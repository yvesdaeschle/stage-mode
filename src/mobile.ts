import { App, Modal, Platform } from 'obsidian';
import type { Stage } from './stage';

export class Viewport {
  constructor(private stage: Stage) {}

  mount() {
    if (!Platform.isMobile) return;
    const root = this.stage.root;
    const requestExit = () => this.stage.requestExit();
    let closing = false;
    const modal = new class extends Modal {
      override onOpen() {
        this.containerEl.addClass('stage-mode-modal');
        this.containerEl.append(root);
      }
      override close() {
        if (closing) super.close();
        else requestExit();
      }
    }(this.stage.app);
    this.stage.register(() => { closing = true; modal.close(); });
    modal.open();
    this.stage.root.focus();
    this.hideNavigation();
  }

  private hideNavigation() {
    // Obsidian's scroll-to-fullscreen hook also updates native mobile navigation bars.
    const nav = (this.stage.app as App & {
      mobileNavbar?: { hideNavigation?: () => void; restoreNavigation?: () => void };
    }).mobileNavbar;
    if (!Platform.isMobile || typeof nav?.hideNavigation !== 'function' ||
        typeof nav.restoreNavigation !== 'function') return;

    const body = this.stage.doc.body;
    const hidden = () => body.classList.contains('is-hidden-nav');
    const hide = () => {
      try { nav.hideNavigation?.(); } catch { /* ignore internal API changes */ }
    };
    const wasHidden = hidden();
    if (!wasHidden) hide();
    if (!hidden()) return;

    // Block Obsidian from briefly showing native iOS bars before the observer can re-hide them.
    const hadOwn = Object.prototype.hasOwnProperty.call(nav, 'restoreNavigation');
    const originalRestore = nav.restoreNavigation;
    const suppressRestore = () => {};
    try { Reflect.set(nav, 'restoreNavigation', suppressRestore); } catch { /* use observer alone */ }

    // Fallback if Obsidian toggles the class directly without calling restoreNavigation().
    const observer = new MutationObserver(() => {
      if (!hidden()) hide();
    });
    observer.observe(body, { attributes: true, attributeFilter: ['class'] });
    this.stage.register(() => {
      observer.disconnect();
      try {
        // Leave a newer hook installed by Obsidian or another plugin intact.
        if (nav.restoreNavigation === suppressRestore) {
          if (hadOwn) Reflect.set(nav, 'restoreNavigation', originalRestore);
          else Reflect.deleteProperty(nav, 'restoreNavigation');
        }
        if (!wasHidden) nav.restoreNavigation?.();
      } catch { /* ignore internal API changes */ }
    });
  }

  private usesTouchLayout() {
    return !!this.stage.win.matchMedia?.('(pointer: coarse), (max-width: 820px)').matches;
  }

  private visibleViewportHeight() {
    const viewport = this.stage.win.visualViewport;
    if (!viewport || (viewport.scale ?? 1) > 1.01 || viewport.height <= 0) return this.stage.win.innerHeight;
    return viewport.height;
  }

  private viewportBaseline = 0;
  private viewportBaselineWidth = 0;

  // Full (keyboard-closed) viewport height. Android shrinks innerHeight together
  // with the visual viewport when the keyboard opens, so the full height must be
  // remembered across a focused textarea; a width change (rotation, window resize)
  // or an unfocused moment re-baselines it.
  private baselineViewportHeight() {
    const candidate = Math.max(this.stage.win.innerHeight, this.visibleViewportHeight());
    if (this.stage.win.innerWidth !== this.viewportBaselineWidth) {
      this.viewportBaselineWidth = this.stage.win.innerWidth;
      this.viewportBaseline = candidate;
    } else if (this.stage.doc.activeElement?.matches('textarea.sm-note-input')) {
      this.viewportBaseline = Math.max(this.viewportBaseline, candidate);
    } else {
      this.viewportBaseline = candidate;
    }
    return this.viewportBaseline;
  }

  private safeInsets() {
    const style = this.stage.win.getComputedStyle(this.stage.root);
    const px = (value: string) => parseFloat(value) || 0;
    return {
      top: px(style.paddingTop),
      right: px(style.paddingRight),
      bottom: px(style.paddingBottom),
      left: px(style.paddingLeft)
    };
  }

  notePopupBounds(width: number, height: number) {
    const visible = this.visibleViewportHeight();
    const full = this.baselineViewportHeight();
    const inset = Math.max(0, full - visible);
    const safe = this.safeInsets();
    // On touch devices the visual viewport does not shrink reliably for the
    // on-screen keyboard (iOS overlays it), so reserve the larger of the measured
    // inset and a conservative share of the full height. Taking the bottom limit
    // against the visible height too keeps Android correct: there both heights
    // shrink together, the keyboard sits below the layout viewport, and the whole
    // visible area is usable (no double subtraction).
    const covered = this.usesTouchLayout() ? Math.max(inset, Math.round(full * .55)) : 0;
    const bottomLimit = Math.min(visible, full - covered);
    const minX = safe.left + 8;
    const minY = safe.top + 8;
    return {
      minX, minY, bottomLimit,
      maxX: Math.max(minX, this.stage.win.innerWidth - safe.right - width - 8),
      maxY: Math.max(minY, bottomLimit - height - 8)
    };
  }

  private keyboardInset() {
    // Pinch zoom is not a keyboard: visibleViewportHeight falls back to innerHeight then.
    return Math.max(0, this.baselineViewportHeight() - this.visibleViewportHeight());
  }

  private viewportKey = '';

  applyViewport() {
    const viewport = this.stage.win.visualViewport;
    const zoomed = !!viewport && (viewport.scale ?? 1) > 1.01;
    const height = this.visibleViewportHeight();
    // iOS anchors fixed elements to the visual viewport, so the engine already applies
    // offsetTop there; adding it again would push the overlay down behind the keyboard.
    const top = viewport && !zoomed && !Platform.isIosApp ? viewport.offsetTop : 0;
    // Viewport events fire every frame while the keyboard slides or the page pans. Writing
    // the inherited properties again would restyle the whole manuscript each time.
    const key = height + ',' + top;
    if (key !== this.viewportKey) {
      this.viewportKey = key;
      this.stage.root.setCssProps({
        '--sm-vv-height': `${height}px`,
        '--sm-vv-top': `${top}px`,
      });
    }
    // On touch layouts the measured inset alone misses iOS (its visual viewport
    // barely changes), so an open note popup counts as keyboard-open there too.
    const keyboard = this.keyboardInset() > 120 || (this.stage.editor.editingNote && this.usesTouchLayout());
    if (keyboard !== this.stage.root.classList.contains('sm-keyboard')) this.stage.root.classList.toggle('sm-keyboard', keyboard);
    if (this.stage.editor.editingNote) this.stage.editor.resize();
  }
}
