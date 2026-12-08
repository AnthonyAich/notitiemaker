// Focus-timer: één blok met een doel, of een pomodoro. Een lopend proces: er wordt niets
// bewaard. De tijd volgt uit een eindtijdstip, zodat ze juist is als de app even op de
// achtergrond stond. Geen DOM; main.js toont de timer.

const MIN = 60000;

export const MODES = {
  block: { label: 'Eén blok', work: [15, 25, 45, 60] },
  pomo25: { label: 'Pomodoro 25/5', work: 25, rest: 5 },
  pomo50: { label: 'Pomodoro 50/10', work: 50, rest: 10 },
};
export const LONG_REST = 15; // minuten, na elk vierde blok
export const LONG_EVERY = 4;

export class FocusTimer extends EventTarget {
  constructor() {
    super();
    this.stop();
  }

  // { mode, minutes (enkel bij 'block'), goal, source: { docId, itemId, line } | null }
  start({ mode = 'block', minutes = 25, goal = '', source = null }, now = Date.now()) {
    this.mode = MODES[mode] ? mode : 'block';
    this.minutes = this.mode === 'block' ? minutes : MODES[this.mode].work;
    this.goal = goal;
    this.source = source;
    this.block = 1;
    this.begin('work', this.minutes, now);
  }

  begin(phase, minutes, now) {
    this.running = true;
    this.phase = phase;
    this.endAt = now + minutes * MIN;
    this.pausedLeft = null;
    this.ended = false; // het einde van deze fase is al gemeld
  }

  get pomodoro() {
    return this.running && this.mode !== 'block';
  }

  restMinutes() {
    return this.block % LONG_EVERY === 0 ? LONG_REST : MODES[this.mode].rest;
  }

  left(now) {
    if (this.pausedLeft != null) return this.pausedLeft;
    return Math.max(0, this.endAt - now);
  }

  // Verwerkt het verstrijken van de tijd; meldt elk einde precies één keer.
  tick(now = Date.now()) {
    if (!this.running || this.pausedLeft != null || this.ended || now < this.endAt) return;
    const end = this.endAt;
    this.ended = true;
    this.emit({ phase: this.phase, block: this.block });
    // Na een werkblok start de pauze vanzelf, gerekend vanaf het einde van het blok.
    if (this.pomodoro && this.phase === 'work') {
      this.begin('rest', this.restMinutes(), end);
      this.tick(now);
    }
  }

  // Volgend werkblok, na een pauze.
  next(now = Date.now()) {
    if (!this.pomodoro) return;
    this.block++;
    this.begin('work', this.minutes, now);
  }

  pause(now = Date.now()) {
    if (this.running && this.pausedLeft == null && !this.ended) this.pausedLeft = this.left(now);
  }

  resume(now = Date.now()) {
    if (this.pausedLeft == null) return;
    this.endAt = now + this.pausedLeft;
    this.pausedLeft = null;
  }

  addMinutes(n, now = Date.now()) {
    if (!this.running) return;
    if (this.pausedLeft != null) { this.pausedLeft += n * MIN; return; }
    this.endAt = Math.max(this.endAt, now) + n * MIN;
    this.ended = false;
  }

  // Huidige fase overslaan, zonder geluid.
  skip(now = Date.now()) {
    if (!this.running) return;
    if (this.pomodoro && this.phase === 'work') this.begin('rest', this.restMinutes(), now);
    else if (this.pomodoro) this.next(now);
    else this.stop();
  }

  stop() {
    this.running = false;
    this.phase = 'work';
    this.block = 0;
    this.goal = '';
    this.source = null;
    this.pausedLeft = null;
    this.ended = false;
  }

  state(now = Date.now()) {
    return {
      running: this.running,
      paused: this.pausedLeft != null,
      done: this.running && this.ended,
      mode: this.mode,
      phase: this.phase,
      block: this.block,
      left: this.running ? this.left(now) : 0,
      goal: this.goal,
      source: this.source,
    };
  }

  emit(detail) {
    this.dispatchEvent(new CustomEvent('end', { detail }));
  }
}
