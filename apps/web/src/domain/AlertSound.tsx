import { useEffect, useRef, useState } from 'react';
import type { Plan } from '@folio/shared';
import { Button } from '../design-system/primitives';
import { useSession } from '../auth/session';

const soundKey = (owner: string) => 'folio.sound.' + owner;
let audio: AudioContext | undefined;
function enabled(owner: string) {
  try {
    return localStorage.getItem(soundKey(owner)) === 'on';
  } catch {
    return false;
  }
}
async function chime() {
  audio ??= new AudioContext();
  await audio.resume();
  const context = audio;
  for (const [i, hz] of [660, 880].entries()) {
    const start = context.currentTime + i * 0.14;
    const tone = context.createOscillator(),
      gain = context.createGain();
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.27);
    tone.connect(gain).connect(context.destination);
    tone.start(start);
    tone.stop(start + 0.28);
  }
}
export function SoundSettings() {
  const owner = useSession().data?.user.id ?? '';
  const [on, setOn] = useState(() => enabled(owner));
  const [error, setError] = useState(false);
  async function update(next: boolean) {
    setError(false);
    try {
      if (next) await chime();
      localStorage.setItem(soundKey(owner), next ? 'on' : 'off');
      setOn(next);
    } catch {
      setError(true);
    }
  }
  return (
    <div className="sound-panel">
      <div>
        <strong>Alert sound</strong>
        <p className="type-caption text-secondary">This browser · {on ? 'On' : 'Off'}</p>
      </div>
      <Button size="Compact" aria-pressed={on} onClick={() => void update(!on)}>
        {on ? 'Mute' : 'Enable sound'}
      </Button>
      {on && (
        <Button size="Compact" onClick={() => void update(true)}>
          Test sound
        </Button>
      )}
      {error && <p role="alert">Sound unavailable. Check browser permissions.</p>}
    </div>
  );
}
export function AlertListener({ owner, plan }: { owner: string; plan: Plan | undefined }) {
  const seen = useRef<Set<string> | null>(null);
  const [latest, setLatest] = useState<Plan['notifications'][number] | null>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    if (!enabled(owner)) return;
    const unlock = () => {
      if (!window.AudioContext) return;
      audio ??= new AudioContext();
      void audio.resume().catch(() => setBlocked(true));
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [owner]);
  useEffect(() => {
    if (!plan) return;
    const key = (n: Plan['notifications'][number]) => n.id + ':' + n.firedAt;
    const previous = seen.current;
    seen.current = new Set(plan.notifications.map(key));
    if (!previous) return;
    const fresh = plan.notifications.find((n) => !n.read && !previous.has(key(n)));
    if (!fresh) return;
    setLatest(fresh);
    setBlocked(false);
    if (enabled(owner)) {
      if (audio?.state === 'running') void chime().catch(() => setBlocked(true));
      else setBlocked(true);
    }
  }, [owner, plan]);
  useEffect(() => {
    if (!latest) return;
    const timer = setTimeout(() => setLatest(null), 10000);
    return () => clearTimeout(timer);
  }, [latest]);
  if (!latest) return null;
  return (
    <div className="alert-toast" role="status">
      <div>
        <strong>
          {latest.instrumentId} crossed {latest.direction} {latest.currency} {latest.target}
        </strong>
        {blocked && <p>Tap Test sound to enable audio.</p>}
      </div>
      <button type="button" onClick={() => setLatest(null)} aria-label="Dismiss notification">
        ×
      </button>
    </div>
  );
}
