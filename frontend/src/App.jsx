import { useState, useCallback, useRef, useMemo, useEffect } from 'react'
import MicButton from './components/MicButton'
import CardChips from './components/CardChips'
import Interpretation from './components/Interpretation'
import ManualInput from './components/ManualInput'
import WaveformAnimation from './components/WaveformAnimation'
import { parseCards } from './utils/cardParser'

// PHASE: ready | listening | interpreting | result
// showManual: boolean overlay state

function StarField() {
  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() < 0.6 ? 1 : Math.random() < 0.8 ? 2 : 3,
        opacity: Math.random() * 0.5 + 0.15,
        delay: Math.random() * 5,
        duration: Math.random() * 4 + 2,
      })),
    []
  )

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {stars.map(s => (
        <div
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            opacity: s.opacity,
            animationName: 'twinkle',
            animationDuration: `${s.duration}s`,
            animationDelay: `${s.delay}s`,
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
            animationDirection: 'alternate',
          }}
        />
      ))}
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 py-8">
      <div className="text-5xl" style={{ animation: 'pulse 2s ease-in-out infinite' }}>
        🔮
      </div>
      <p className="text-purple-300 text-sm" style={{ animation: 'pulse 2s ease-in-out infinite' }}>
        As cartas estão sendo lidas...
      </p>
      <div className="w-full space-y-3 mt-4">
        {[90, 75, 85, 60, 80].map((w, i) => (
          <div
            key={i}
            className="h-4 bg-purple-900/50 rounded-lg"
            style={{
              width: `${w}%`,
              animation: `pulse 1.5s ease-in-out infinite`,
              animationDelay: `${i * 0.15}s`,
            }}
          />
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [phase, setPhase] = useState('ready')
  const [showManual, setShowManual] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [cards, setCards] = useState([])
  const [interpretation, setInterpretation] = useState('')
  const [error, setError] = useState(null)

  const recognitionRef = useRef(null)
  const phaseRef = useRef('ready')
  useEffect(() => { phaseRef.current = phase }, [phase])

  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      setError('Reconhecimento de voz não suportado. Use o Google Chrome para a melhor experiência.')
      return
    }

    const recognition = new SR()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'pt-BR'

    recognition.onresult = (event) => {
      let final = ''
      let interim = ''
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) final += event.results[i][0].transcript + ' '
        else interim += event.results[i][0].transcript
      }
      const full = (final + interim).trim()
      setTranscript(full)
      setCards(parseCards(full))
    }

    recognition.onerror = (e) => {
      if (e.error === 'not-allowed') {
        setError('Permissão de microfone negada. Verifique as configurações do navegador.')
      } else if (e.error !== 'aborted' && e.error !== 'no-speech') {
        setError(`Erro no reconhecimento de voz: ${e.error}`)
      }
      setPhase('ready')
    }

    recognition.onend = () => {
      if (phaseRef.current === 'listening') setPhase('ready')
    }

    recognitionRef.current = recognition
    setTranscript('')
    setCards([])
    setError(null)
    setPhase('listening')
    recognition.start()
  }, [])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setPhase('ready')
  }, [])

  const interpret = useCallback(async (cardsToInterpret) => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }

    setPhase('interpreting')
    setInterpretation('')
    setError(null)

    try {
      const response = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cards: cardsToInterpret }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || `Erro ${response.status}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let fullText = ''
      let resultStarted = false

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const raw = line.slice(6).trim()

          if (raw === '[DONE]') {
            setPhase('result')
            return
          }

          try {
            const payload = JSON.parse(raw)
            if (payload.error) throw new Error(payload.error)
            if (payload.text) {
              fullText += payload.text
              setInterpretation(fullText)
              if (!resultStarted) {
                setPhase('result')
                resultStarted = true
              }
            }
          } catch (parseErr) {
            if (parseErr.message && parseErr.message !== 'Unexpected end of JSON input') {
              throw parseErr
            }
          }
        }
      }

      setPhase('result')
    } catch (err) {
      console.error('Interpret error:', err)
      setError(
        err.message || 'Não foi possível obter a interpretação. Verifique sua conexão e tente novamente.'
      )
      setPhase(cards.length > 0 ? 'listening' : 'ready')
    }
  }, [cards.length])

  const reset = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setPhase('ready')
    setShowManual(false)
    setTranscript('')
    setCards([])
    setInterpretation('')
    setError(null)
  }, [])

  const isListening = phase === 'listening'
  const isInterpreting = phase === 'interpreting'
  const isResult = phase === 'result'
  const showLoading = isInterpreting && !interpretation
  const showText = (isResult || (isInterpreting && interpretation.length > 0))
  const showInput = (phase === 'ready' || phase === 'listening') && !showManual

  return (
    <div className="min-h-screen bg-mystic flex flex-col items-center">
      <StarField />

      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-purple-900/20 blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-48 h-48 rounded-full bg-indigo-900/15 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md min-h-screen flex flex-col px-5 pt-10 pb-6">

        {/* Header */}
        <header className="text-center mb-8 shrink-0">
          <div className="text-5xl mb-3">🔮</div>
          <h1 className="text-3xl font-bold text-amber-400 tracking-wide">
            Tiragem Cigana
          </h1>
          <p className="text-purple-300/80 text-sm mt-1.5 italic">
            Descubra o que as cartas têm a dizer
          </p>
        </header>

        {/* Error toast */}
        {error && (
          <div className="mb-5 p-3.5 bg-red-950/70 border border-red-700/60 rounded-xl text-red-200 text-sm flex items-start gap-2 shrink-0">
            <span className="text-lg leading-none">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* ── INPUT STATE ── */}
        {showInput && (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              {isListening && <WaveformAnimation />}

              <MicButton
                isListening={isListening}
                onClick={isListening ? stopListening : startListening}
              />

              {!isListening && (
                <p className="text-purple-300/70 text-sm text-center">
                  Toque para falar as cartas
                </p>
              )}
              {isListening && (
                <p className="text-purple-400 text-sm" style={{ animation: 'pulse 2s ease-in-out infinite' }}>
                  Ouvindo... fale as cartas
                </p>
              )}
            </div>

            {/* Live transcript */}
            {transcript && (
              <div className="mb-5 shrink-0">
                <p className="text-[11px] text-purple-500 uppercase tracking-widest mb-2">
                  Transcrito
                </p>
                <p className="text-slate-400 text-sm italic bg-purple-900/20 border border-purple-800/40 rounded-xl p-3">
                  "{transcript}"
                </p>
              </div>
            )}

            {/* Detected cards + interpret button */}
            {cards.length > 0 && (
              <div className="mb-5 shrink-0">
                <p className="text-[11px] text-purple-500 uppercase tracking-widest mb-2">
                  Cartas detectadas ({cards.length})
                </p>
                <CardChips cards={cards} />
                <button
                  onClick={() => interpret(cards)}
                  className="mt-4 w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl transition-all active:scale-95 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                >
                  ✨ Interpretar
                </button>
              </div>
            )}

            {/* Manual link */}
            <button
              onClick={() => setShowManual(true)}
              className="text-purple-500 hover:text-purple-400 text-sm underline underline-offset-2 text-center transition-colors shrink-0"
            >
              ou digite as cartas manualmente
            </button>
          </div>
        )}

        {/* ── MANUAL INPUT ── */}
        {showManual && !showText && (
          <div className="flex-1">
            <ManualInput
              onInterpret={interpret}
              onBack={() => setShowManual(false)}
            />
          </div>
        )}

        {/* ── LOADING SKELETON ── */}
        {showLoading && <LoadingSkeleton />}

        {/* ── RESULT / STREAMING ── */}
        {showText && (
          <Interpretation
            text={interpretation}
            cards={cards}
            isStreaming={isInterpreting}
            onReset={reset}
          />
        )}
      </div>
    </div>
  )
}
