import { useState } from 'react'
import CardChips from './CardChips'

export default function ManualInput({ onInterpret, onBack }) {
  const [input, setInput] = useState('')

  const cards = input
    .split(',')
    .map(c => c.trim())
    .filter(c => c.length > 0)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (cards.length > 0) onInterpret(cards)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-purple-400 hover:text-purple-300 text-sm self-start transition-colors"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
          <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
        Voltar
      </button>

      <div>
        <label className="block text-xs text-purple-400 uppercase tracking-widest mb-2">
          Cartas tiradas (separadas por vírgula)
        </label>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ex: Ás de Ouros, Dama de Espadas, Rei de Copas"
          rows={4}
          className="w-full bg-purple-900/20 border border-purple-700/60 rounded-xl p-4 text-slate-200 text-sm resize-none focus:outline-none focus:border-purple-500 placeholder:text-slate-600 transition-colors"
        />
        <p className="mt-1.5 text-xs text-slate-500">
          Também aceita: Valete, Cavaleiro, Dama, Rei, Ás, 2–10 nos naipes Ouros, Copas, Espadas, Paus
        </p>
      </div>

      {cards.length > 0 && (
        <div>
          <p className="text-xs text-purple-400 uppercase tracking-widest mb-2">
            {cards.length} carta{cards.length > 1 ? 's' : ''}
          </p>
          <CardChips cards={cards} />
        </div>
      )}

      <button
        type="submit"
        disabled={cards.length === 0}
        className="w-full py-3.5 bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-amber-400 text-black font-bold rounded-xl transition-all active:scale-95"
      >
        ✨ Interpretar
      </button>
    </form>
  )
}
