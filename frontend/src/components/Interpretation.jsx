import { useRef, useEffect, useState } from 'react'

// Render WhatsApp-style formatting: *bold* → <strong>, _italic_ → <em>
function formatLine(line) {
  return line
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
    .replace(/_([^_\n]+)_/g, '<em>$1</em>')
}

function InterpretationText({ text }) {
  const paragraphs = text.split('\n')

  return (
    <div className="interpretation space-y-1 text-slate-200 leading-relaxed text-[15px]">
      {paragraphs.map((line, i) =>
        line === '' ? (
          <div key={i} className="h-3" />
        ) : (
          <p
            key={i}
            dangerouslySetInnerHTML={{ __html: formatLine(line) }}
          />
        )
      )}
    </div>
  )
}

export default function Interpretation({ text, cards, isStreaming, onReset }) {
  const bottomRef = useRef(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (isStreaming && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [text, isStreaming])

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Fallback for older browsers
      const el = document.createElement('textarea')
      el.value = text
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Card summary header */}
      {cards.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4 pb-4 border-b border-purple-800/50">
          {cards.map((c, i) => (
            <span key={i} className="text-xs px-2 py-1 bg-purple-900/50 rounded-full text-purple-300">
              {c}
            </span>
          ))}
        </div>
      )}

      {/* Scrollable text */}
      <div className="flex-1 overflow-y-auto">
        <InterpretationText text={text} />
        {isStreaming && (
          <span
            className="inline-block w-2 h-5 bg-amber-400 ml-1 rounded-sm align-middle"
            style={{ animation: 'pulse 0.8s ease-in-out infinite' }}
          />
        )}
        <div ref={bottomRef} className="h-4" />
      </div>

      {/* Action buttons — only when done streaming */}
      {!isStreaming && text && (
        <div className="space-y-3 pt-4 pb-2">
          <button
            onClick={copyToClipboard}
            className={`
              w-full py-3.5 font-bold rounded-xl transition-all active:scale-95
              ${copied
                ? 'bg-green-700 text-white'
                : 'bg-green-600 hover:bg-green-500 text-white'
              }
            `}
          >
            {copied ? '✓ Copiado!' : '📱 Copiar para WhatsApp'}
          </button>
          <button
            onClick={onReset}
            className="w-full py-3.5 bg-purple-900/60 hover:bg-purple-900 border border-purple-700/60 text-purple-200 font-semibold rounded-xl transition-all active:scale-95"
          >
            🔄 Nova Tiragem
          </button>
        </div>
      )}
    </div>
  )
}
