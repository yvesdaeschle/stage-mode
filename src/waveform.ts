// Five adjacent 32 ms slices, timed by the audio clock rather than the display.
const columnSeconds = 0.032;
export const columns = 5;

function speechLevel(samples: Float32Array): number {
  let energy = 0, peak = 0;
  for (const sample of samples) {
    energy += sample * sample;
    peak = Math.max(peak, Math.abs(sample));
  }
  // RMS follows speech; a limited peak contribution keeps brief attacks.
  const amplitude = Math.max(Math.sqrt(energy / samples.length), peak * 0.25);
  const db = 20 * Math.log10(amplitude);
  // Gate room noise below -46 dB and shape quiet speech with a soft curve so
  // silence stays a tiny row of dots instead of a large waveform.
  const level = Math.max(0, Math.min(1, (db + 46) / 36));
  return level ** 1.15;
}

// Read complete slices only. A late screen refresh can catch up several
// columns without duplicating a peak or retaining audio from before resume.
export function readEnvelope(data: Float32Array, width: number, elapsed: number, heights: Uint8Array) {
  const end = data.length - elapsed % width;
  const first = end - heights.length * width;
  for (let i = 0; i < heights.length; i++) {
    const start = first + i * width;
    const level = start < data.length - elapsed ? 0 : speechLevel(data.subarray(start, start + width));
    heights[i] = Math.round(2 + 14 * level);
  }
}

export function microphoneMeter(context: AudioContext, stream: MediaStream, bars: HTMLElement[]) {
  const analyser = context.createAnalyser();
  // Reserve one extra slice for the unfinished right edge.
  const width = Math.min(Math.floor(32768 / (columns + 1)), Math.round(context.sampleRate * columnSeconds));
  analyser.fftSize = 2 ** Math.ceil(Math.log2(width * (columns + 1)));
  const source = context.createMediaStreamSource(stream);
  source.connect(analyser);
  const data = new Float32Array(analyser.fftSize);
  const envelope = new Uint8Array(bars.length);
  const win = bars[0].ownerDocument.defaultView ?? window;
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, previous = 0, started = 0, active = false;
  const heights = new Uint8Array(bars.length);

  function clear() {
    heights.fill(0);
    for (const bar of bars) bar.style.removeProperty('--sm-level');
  }
  function draw() {
    frame = win.requestAnimationFrame(draw);
    const elapsed = Math.round((context.currentTime - started) * context.sampleRate);
    const completed = Math.floor(elapsed / width);
    if (completed <= previous) return;
    previous = completed;
    analyser.getFloatTimeDomainData(data);
    readEnvelope(data, width, elapsed, envelope);
    bars.forEach((bar, i) => {
      const height = envelope[i];
      if (heights[i] === height) return;
      heights[i] = height;
      bar.setCssProps({'--sm-level': height + 'px'});
    });
  }
  function sync() {
    win.cancelAnimationFrame(frame);
    clear();
    if (active && !reduced.matches && context.state === 'running') {
      previous = 0;
      started = context.currentTime;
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
