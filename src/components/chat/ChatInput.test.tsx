import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChatInput } from './ChatInput'

let lastInstance: FakeSpeechRecognition | null = null
const setLastInstance = (instance: FakeSpeechRecognition) => {
  lastInstance = instance
}

class FakeSpeechRecognition {
  lang = ''
  interimResults = false
  continuous = false
  onresult: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  start = vi.fn()
  stop = vi.fn()

  constructor() {
    setLastInstance(this)
  }
}

describe('ChatInput microphone errors', () => {
  afterEach(() => {
    // @ts-expect-error test-only global cleanup
    delete window.SpeechRecognition
  })

  it('shows a hint and stops "listening" when speech recognition errors out', () => {
    // @ts-expect-error test-only global stub
    window.SpeechRecognition = FakeSpeechRecognition

    render(<ChatInput onSend={vi.fn()} />)

    fireEvent.click(screen.getByLabelText('Spracheingabe starten'))
    expect(screen.getByLabelText('Aufnahme läuft')).toBeInTheDocument()

    act(() => lastInstance?.onerror?.())

    expect(screen.getByLabelText('Spracheingabe starten')).toBeInTheDocument()
    expect(
      screen.getByText('Spracheingabe hat nicht geklappt — bitte tippe deine Nachricht stattdessen.'),
    ).toBeInTheDocument()
  })

  it('clears a previous error when a new recording starts', () => {
    // @ts-expect-error test-only global stub
    window.SpeechRecognition = FakeSpeechRecognition

    render(<ChatInput onSend={vi.fn()} />)

    fireEvent.click(screen.getByLabelText('Spracheingabe starten'))
    act(() => lastInstance?.onerror?.())
    expect(screen.getByText(/Spracheingabe hat nicht geklappt/)).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Spracheingabe starten'))
    expect(screen.queryByText(/Spracheingabe hat nicht geklappt/)).not.toBeInTheDocument()
  })

  it('clears a previous error when the user sends a typed message instead', () => {
    // @ts-expect-error test-only global stub
    window.SpeechRecognition = FakeSpeechRecognition

    render(<ChatInput onSend={vi.fn()} />)

    fireEvent.click(screen.getByLabelText('Spracheingabe starten'))
    act(() => lastInstance?.onerror?.())
    expect(screen.getByText(/Spracheingabe hat nicht geklappt/)).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('Beschreibe deine Traumreise…'), {
      target: { value: 'Hallo' },
    })
    fireEvent.click(screen.getByLabelText('Senden'))

    expect(screen.queryByText(/Spracheingabe hat nicht geklappt/)).not.toBeInTheDocument()
  })

  it('announces the microphone error to screen readers via role="status"', () => {
    // @ts-expect-error test-only global stub
    window.SpeechRecognition = FakeSpeechRecognition

    render(<ChatInput onSend={vi.fn()} />)

    fireEvent.click(screen.getByLabelText('Spracheingabe starten'))
    act(() => lastInstance?.onerror?.())

    expect(screen.getByRole('status')).toHaveTextContent('Spracheingabe hat nicht geklappt')
  })
})

describe('ChatInput microphone stop', () => {
  afterEach(() => {
    // @ts-expect-error test-only global cleanup
    delete window.SpeechRecognition
  })

  it('stops the running recognition instead of starting a new one on a second click', () => {
    // @ts-expect-error test-only global stub
    window.SpeechRecognition = FakeSpeechRecognition

    render(<ChatInput onSend={vi.fn()} />)

    fireEvent.click(screen.getByLabelText('Spracheingabe starten'))
    expect(lastInstance?.start).toHaveBeenCalledTimes(1)
    const runningInstance = lastInstance

    fireEvent.click(screen.getByLabelText('Aufnahme läuft'))

    expect(runningInstance?.stop).toHaveBeenCalledTimes(1)
    expect(lastInstance).toBe(runningInstance)
  })

  it('goes back to the idle state once the stopped recognition fires onend', () => {
    // @ts-expect-error test-only global stub
    window.SpeechRecognition = FakeSpeechRecognition

    render(<ChatInput onSend={vi.fn()} />)

    fireEvent.click(screen.getByLabelText('Spracheingabe starten'))
    fireEvent.click(screen.getByLabelText('Aufnahme läuft'))
    act(() => lastInstance?.onend?.())

    expect(screen.getByLabelText('Spracheingabe starten')).toBeInTheDocument()
  })

  it('stops a running recognition when the component unmounts', () => {
    // @ts-expect-error test-only global stub
    window.SpeechRecognition = FakeSpeechRecognition

    render(<ChatInput onSend={vi.fn()} />)

    fireEvent.click(screen.getByLabelText('Spracheingabe starten'))
    const runningInstance = lastInstance

    cleanup()

    expect(runningInstance?.stop).toHaveBeenCalledTimes(1)
  })
})

describe('ChatInput accessible name', () => {
  it('exposes the placeholder as an accessible label on the text field', () => {
    render(<ChatInput onSend={vi.fn()} />)

    expect(screen.getByLabelText('Beschreibe deine Traumreise…')).toBeInTheDocument()
  })

  it('exposes a custom placeholder as the accessible label too', () => {
    render(<ChatInput onSend={vi.fn()} placeholder="Frag mich etwas zu deiner Reise…" />)

    expect(screen.getByLabelText('Frag mich etwas zu deiner Reise…')).toBeInTheDocument()
  })
})

describe('ChatInput Enter key', () => {
  it('sends the message when pressing Enter', () => {
    const onSend = vi.fn()
    render(<ChatInput onSend={onSend} />)

    fireEvent.change(screen.getByPlaceholderText('Beschreibe deine Traumreise…'), {
      target: { value: 'Hallo' },
    })
    fireEvent.keyDown(screen.getByPlaceholderText('Beschreibe deine Traumreise…'), { key: 'Enter' })

    expect(onSend).toHaveBeenCalledWith('Hallo')
  })

  it('does not send the message when Enter confirms an IME composition', () => {
    const onSend = vi.fn()
    render(<ChatInput onSend={onSend} />)

    fireEvent.change(screen.getByPlaceholderText('Beschreibe deine Traumreise…'), {
      target: { value: 'こんにちは' },
    })
    fireEvent.keyDown(screen.getByPlaceholderText('Beschreibe deine Traumreise…'), {
      key: 'Enter',
      isComposing: true,
    })

    expect(onSend).not.toHaveBeenCalled()
  })
})
