import { App, Notice, TFile, normalizePath, requireApiVersion, setIcon } from 'obsidian';
import { columns, microphoneMeter } from './waveform';
import { messages } from './i18n';
import { defaults, type Options } from './options';

function actionNotice(text: string, label: string, action: () => void, duration: number) {
  const fragment = createFragment();
  fragment.append(text + ' ');
  const button = fragment.createEl('button', { text: label });
  const notice = new Notice(fragment, duration);
  button.onclick = () => { notice.hide(); action(); };
}

function timestamp(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
    + ' ' + [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join('-');
}

// Keep chunks in order, including the final dataavailable event before stop.
// Older Vault APIs only support whole-file writes.
class Take {
  private queue: Blob[] = [];
  private file?: TFile;
  private writing = Promise.resolve();
  private failed = false;
  private readonly name: string;
  constructor(private app: App, private note: TFile, private prefs: Options, private mimeType: string) {
    this.name = note.basename.replace(/[\\/:*?"<>|#^[\]]/g, '-') + ' – ' + timestamp(new Date());
  }

  push(chunk: Blob) {
    if (!chunk.size) return;
    this.queue.push(chunk);
    if (requireApiVersion('1.12.3')) {
      this.writing = this.writing.then(async () => {
        if (this.failed) return;
        try { await this.write(); }
        catch { this.failed = true; }
      });
    }
  }

  private async write() {
    const vault = this.app.vault;
    const count = this.queue.length;
    if (!count) return;
    const data = await new Blob(this.queue).arrayBuffer();
    if (this.file && requireApiVersion('1.12.3')) await vault.appendBinary(this.file, data);
    else {
      const mime = this.queue[0].type || this.mimeType;
      const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
      const folder = normalizePath(this.prefs.folder.trim() || defaults.folder);
      if (folder.split('/').some(part => part.startsWith('.'))) throw Error('Invalid folder');
      if (!vault.getAbstractFileByPath(folder)) await vault.createFolder(folder);
      const base = folder + '/' + this.name;
      let path = base + '.' + ext;
      for (let i = 2; vault.getAbstractFileByPath(path); i++) path = base + ' (' + i + ').' + ext;
      this.file = await vault.createBinary(path, data);
    }
    this.queue.splice(0, count);
  }

  async finish() {
    const t = messages();
    await this.writing;
    try { await this.write(); }
    catch {
      actionNotice(t.saveError, t.retryAudio, () => { void this.finish(); }, 0);
      return;
    }
    const file = this.file;
    if (!file) { new Notice(t.saveError); return; }
    actionNotice(t.savedAudio, t.openAudio, () => { void this.app.workspace.getLeaf(true).openFile(file); }, 8000);
    if (this.prefs.embed) {
      try {
        const link = this.app.fileManager.generateMarkdownLink(file, this.note.path);
        await this.app.vault.append(this.note, '\n\n' + (link.startsWith('!') ? link : '!' + link) + '\n');
      } catch { new Notice(t.embedError); }
    }
  }
}

export class StageAudio {
  private recorder?: MediaRecorder;
  private context?: AudioContext;
  private meter?: ReturnType<typeof microphoneMeter>;
  private pending = false;
  private attempt = 0;
  private closed = false;
  private readonly wave: HTMLElement;
  private readonly bars: HTMLElement[];
  private readonly mic: HTMLElement;
  private readonly save: HTMLButtonElement;
  get busy() { return this.pending || !!this.recorder; }
  get enabled() { return this.prefs.recording && this.prefs.clock === 'timer'; }

  constructor(private app: App, private note: TFile, private prefs: Options,
    private clock: HTMLElement, private parent: HTMLElement, private reset: () => void) {
    this.wave = clock.createSpan({ cls: 'sm-wave', attr: { 'aria-hidden': 'true' } });
    this.mic = this.wave.createSpan();
    setIcon(this.mic, 'mic');
    this.bars = Array.from({length: columns}, () => this.wave.createEl('i'));
    this.save = parent.createEl('button', { cls: 'sm-button sm-save', text: messages().saveAudio });
    this.save.onclick = () => { this.reset(); this.clock.focus(); };
    this.refresh();
  }

  refresh() {
    this.wave.hidden = !this.enabled;
    const muted = this.recorder?.state === 'recording' && this.recorder.stream.getAudioTracks().some(track => track.muted);
    this.mic.hidden = !!this.recorder && !muted;
    if (this.wave.classList.contains('is-muted') !== Boolean(muted)) setIcon(this.mic, muted ? 'mic-off' : 'mic');
    this.wave.classList.toggle('is-muted', !!muted);
    this.wave.classList.toggle('is-ready', !this.recorder);
    this.wave.classList.toggle('is-live', this.recorder?.state === 'recording');
    this.wave.classList.toggle('is-waiting', this.pending);
    if (this.recorder?.state === 'paused') this.parent.append(this.save);
    else this.save.remove();
    this.clock.setAttribute('aria-busy', String(this.pending));
    if (this.pending || muted) this.clock.setAttribute('aria-description', muted ? messages().micMuted : messages().waiting);
    else this.clock.removeAttribute('aria-description');
  }

  async start(run: () => void) {
    if (this.pending || this.closed) return;
    const attempt = ++this.attempt;
    this.pending = true;
    this.refresh();
    let stream: MediaStream | undefined;
    try {
      if (this.recorder) {
        this.recorder.resume();
        for (const track of this.recorder.stream.getAudioTracks()) track.enabled = true;
      }
      else {
        const mimeType = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
          .find(type => MediaRecorder.isTypeSupported(type));
        if (!mimeType) throw Error('Unsupported audio format');
        try {
          this.context = new AudioContext();
          void this.context.resume().catch(() => {});
        } catch { /* The meter is optional. */ }
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (this.closed || attempt !== this.attempt) { stream.getTracks().forEach(track => track.stop()); return; }
        const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: this.prefs.quality === 'high' ? 128000 : 64000 });
        const take = new Take(this.app, this.note, this.prefs, recorder.mimeType || mimeType);
        const interrupt = () => {
          if (this.recorder !== recorder) return;
          new Notice(messages().interrupted);
          this.reset();
        };
        recorder.ondataavailable = event => take.push(event.data);
        recorder.onstop = () => { interrupt(); void take.finish(); };
        recorder.onerror = interrupt;
        for (const track of stream.getAudioTracks()) {
          track.onended = interrupt;
          track.onmute = track.onunmute = () => {
            if (this.recorder !== recorder || recorder.state !== 'recording') return;
            if (track.muted) {
              this.meter?.pause();
              new Notice(messages().micMuted);
            } else this.meter?.start();
            this.refresh();
          };
        }
        recorder.start(15000);
        this.recorder = recorder;
      }
    } catch {
      if (attempt !== this.attempt) return;
      stream?.getTracks().forEach(track => track.stop());
      this.finish();
      new Notice(messages().micError);
      return;
    } finally {
      if (attempt === this.attempt) this.pending = false;
      this.refresh();
    }
    run();
    try {
      if (this.context) this.meter ??= microphoneMeter(this.context, this.recorder.stream, this.bars);
      if (!this.wave.classList.contains('is-muted')) this.meter?.start();
    } catch { /* A missing analyser must not stop the recording. */ }
  }

  pause() {
    if (this.recorder?.state !== 'recording') return;
    this.recorder.pause();
    for (const track of this.recorder.stream.getAudioTracks()) track.enabled = false;
    this.meter?.pause();
    this.refresh();
  }

  finish() {
    this.attempt++;
    this.pending = false;
    this.meter?.dispose();
    this.meter = undefined;
    const recorder = this.recorder;
    this.recorder = undefined;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    recorder?.stream.getTracks().forEach(track => track.stop());
    void this.context?.close().catch(() => {});
    this.context = undefined;
    this.refresh();
  }

  dispose() {
    this.closed = true;
    this.finish();
  }
}
