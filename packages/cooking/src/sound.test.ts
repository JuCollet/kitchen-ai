import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Sound = typeof import('./sound')

/** A minimal stand-in for Web Audio, which jsdom does not have. */
class FakeAudioContext {
  static created = 0
  state: AudioContextState = 'suspended'
  currentTime = 0
  sampleRate = 44_100
  destination = {}
  oscillators = 0
  constructor() {
    FakeAudioContext.created++
    FakeAudioContext.last = this
  }
  static last: FakeAudioContext | null = null
  resume = vi.fn(() => {
    this.state = 'running'
    return Promise.resolve()
  })
  createBuffer = vi.fn(() => ({}))
  createBufferSource = vi.fn(() => ({ buffer: null, connect: vi.fn(), start: vi.fn() }))
  createGain = () => ({
    gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
  })
  createOscillator = () => {
    this.oscillators++
    return {
      frequency: { value: 0 },
      connect: (node: unknown) => node,
      start: vi.fn(),
      stop: vi.fn(),
    }
  }
}

// The shared context lives in the module: each test gets a fresh copy.
async function load(): Promise<Sound> {
  vi.resetModules()
  return import('./sound')
}

describe('sound', () => {
  beforeEach(() => {
    FakeAudioContext.created = 0
    FakeAudioContext.last = null
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('unlocks one context on the tap and reuses it when the timer rings', async () => {
    vi.stubGlobal('AudioContext', FakeAudioContext)
    const { ring, unlockSound } = await load()

    unlockSound()
    const audio = FakeAudioContext.last!
    expect(audio.resume).toHaveBeenCalledTimes(1)
    expect(audio.createBufferSource).toHaveBeenCalledTimes(1)

    unlockSound()
    ring()
    expect(FakeAudioContext.created).toBe(1)
    expect(audio.oscillators).toBe(2)
  })

  it('vibrates where the device can', async () => {
    const vibrate = vi.fn(() => true)
    vi.stubGlobal('navigator', { ...navigator, vibrate })
    const { ring } = await load()

    ring()
    expect(vibrate).toHaveBeenCalledWith([300, 150, 300])
  })

  it('stays silent and safe without Web Audio', async () => {
    vi.stubGlobal('AudioContext', undefined)
    const { ring, unlockSound } = await load()

    expect(() => {
      unlockSound()
      ring()
    }).not.toThrow()
  })

  it('stays silent and safe when the host refuses audio', async () => {
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('NotAllowedError')
        }
      },
    )
    const { ring, unlockSound } = await load()

    expect(() => {
      unlockSound()
      ring()
    }).not.toThrow()
  })
})
