// One column per 40 ms of microphone history. The analyser window overlaps
// adjacent samples so that a short consonant between frames is still visible.
export const columns = 7;

function speechLevel(samples: Float32Array): number {
  let energy = 0, peak = 0;
  for (const sample of samples) {
    energy += sample * sample;
    peak = Math.max(peak, Math.abs(sample));
  }
  // RMS follows speech; a limited peak contribution keeps brief attacks.
  const amplitude = Math.max(Math.sqrt(energy / samples.length), peak * 0.25);
  const db = 20 * Math.log10(amplitude);
  return Math.max(0, Math.min(1, (db + 55) / 50));
}

export function microphoneMeter(context: AudioContext, stream: MediaStream, bars: HTMLElement[]) {
  const analyser = context.createAnalyser();
  analyser.fftSize = Math.min(32768, 2 ** Math.ceil(Math.log2(context.sampleRate * 0.06)));
  const source = context.createMediaStreamSource(stream);
  source.connect(analyser);
  const data = new Float32Array(analyser.fftSize);
  const history = new Float32Array(bars.length);
  const win = bars[0].ownerDocument.defaultView ?? window;
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, previous = 0, started = 0, active = false;
  const heights = new Uint8Array(bars.length);

  function clear() {
    history.fill(0);
    heights.fill(0);
    for (const bar of bars) bar.style.removeProperty('--sm-level');
  }
  function draw(now: number) {
    frame = win.requestAnimationFrame(draw);
    if (now - previous < 40) return;
    if (now - previous > 300) history.fill(0);
    previous = now;
    analyser.getFloatTimeDomainData(data);
    // Ignore samples that predate a resume.
    const count = Math.min(data.length, Math.floor((now - started) * context.sampleRate / 1000));
    if (count < 1) return;
    const level = speechLevel(data.subarray(data.length - count));
    history.copyWithin(0, 1);
    history[history.length - 1] = Math.max(level, history[history.length - 2] * 0.55);
    bars.forEach((bar, i) => {
      const height = Math.round(3 + 18 * history[i]);
      if (heights[i] === height) return;
      heights[i] = height;
      bar.setCssProps({'--sm-level': height + 'px'});
    });
  }
  function sync() {
    win.cancelAnimationFrame(frame);
    clear();
    if (active && !reduced.matches && context.state === 'running') {
      previous = started = win.performance.now();
      frame = win.requestAnimationFrame(draw);
    }
  }
  context.addEventListener('statechange', sync);
  reduced.addEventListener('change', sync);
  return {
    start() {
      active = true;
      if (context.state !== 'running') void context.resume().catch(() => {});
      sync();
    },
    pause() {
      active = false;
      sync();
    },
    dispose() {
      context.removeEventListener('statechange', sync);
      reduced.removeEventListener('change', sync);
      active = false;
      sync();
      source.disconnect();
      analyser.disconnect();
    },
  };
}
