/**
 * The end-of-timer alarm. Phone browsers (Safari on iOS, Chrome on Android) only let a page start
 * sound from a tap: an AudioContext created later, when the timer reaches zero, stays suspended and
 * plays nothing. So one shared context is created, or resumed, during the tap on a timer button
 * (`unlockSound`), and the alarm (`ring`) reuses it minutes later.
 *
 * Everything here is best effort and never throws: without Web Audio or vibration (tests, a host
 * frame that forbids them) the screen still shows that the time is up.
 */

let shared: AudioContext | null = null

function context(): AudioContext | null {
  if (shared) return shared
  if (typeof AudioContext === 'undefined') return null
  try {
    shared = new AudioContext()
  } catch {
    return null
  }
  return shared
}

/** Call from a tap handler (Start, +1 min) so that the alarm may sound later. */
export function unlockSound() {
  try {
    const audio = context()
    if (!audio) return
    if (audio.state !== 'running') void audio.resume().catch(() => {})
    // Older iOS versions only unlock once something actually plays inside the gesture: a silent
    // one-sample buffer is enough and inaudible.
    const silence = audio.createBufferSource()
    silence.buffer = audio.createBuffer(1, 1, audio.sampleRate)
    silence.connect(audio.destination)
    silence.start()
  } catch {
    // No sound possible: the screen still shows the time is up.
  }
}

/** A short double beep, and a double vibration where the device supports it (Android). */
export function ring() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([300, 150, 300])
    }
  } catch {
    // Vibration refused by the host frame.
  }
  try {
    const audio = context()
    if (!audio) return
    // Resuming outside a gesture works on desktop browsers and after an iOS interruption
    // (a call, another app's sound); on a phone where no tap unlocked it, it stays silent.
    if (audio.state !== 'running') void audio.resume().catch(() => {})
    const at = audio.currentTime
    for (const offset of [0, 0.35]) {
      const tone = audio.createOscillator()
      const gain = audio.createGain()
      tone.frequency.value = 880
      gain.gain.setValueAtTime(0.25, at + offset)
      gain.gain.exponentialRampToValueAtTime(0.001, at + offset + 0.3)
      tone.connect(gain).connect(audio.destination)
      tone.start(at + offset)
      tone.stop(at + offset + 0.3)
    }
  } catch {
    // No sound possible: the screen still shows the time is up.
  }
}
