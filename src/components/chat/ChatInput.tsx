import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Mic, MicOff, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { isSpeechRecognitionSupported, startListening } from '@/lib/ai/speech'
import { cn } from '@/lib/utils'

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
  placeholder?: string
}

export function ChatInput({ onSend, disabled, placeholder = 'Beschreibe deine Traumreise…' }: ChatInputProps) {
  const [value, setValue] = useState('')
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  const recognitionRef = useRef<ReturnType<typeof startListening>>(null)
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => () => recognitionRef.current?.stop(), [])

  const handleSend = () => {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
    setMicError(null)
  }

  const handleMicClick = () => {
    if (!isSpeechRecognitionSupported()) return
    if (listening) {
      recognitionRef.current?.stop()
      return
    }
    setMicError(null)
    setListening(true)
    recognitionRef.current = startListening(
      (transcript) => setValue((prev) => (prev ? `${prev} ${transcript}` : transcript)),
      () => setListening(false),
      () => setMicError('Spracheingabe hat nicht geklappt — bitte tippe deine Nachricht stattdessen.'),
    )
  }

  return (
    <div className="flex flex-col gap-1 border-t border-border bg-background p-3">
      <div className="flex items-center gap-2">
        {isSpeechRecognitionSupported() && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleMicClick}
            disabled={disabled}
            className={cn(listening && 'border-teal text-teal')}
            aria-label={listening ? 'Aufnahme läuft' : 'Spracheingabe starten'}
          >
            {listening ? <Mic className={prefersReducedMotion ? undefined : 'animate-pulse'} /> : <MicOff />}
          </Button>
        )}
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) handleSend()
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          disabled={disabled}
          className="flex-1"
        />
        <Button
          type="button"
          size="icon"
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="bg-teal text-navy hover:bg-teal/90"
          aria-label="Senden"
        >
          <Send />
        </Button>
      </div>
      {micError && (
        <p role="status" className="text-xs text-muted-foreground">
          {micError}
        </p>
      )}
    </div>
  )
}
