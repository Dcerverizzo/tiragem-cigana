export default function CardChips({ cards }) {
  if (!cards.length) return null

  return (
    <div className="flex flex-wrap gap-2">
      {cards.map((card, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950 border border-purple-600/70 rounded-full text-sm text-purple-200 font-medium"
        >
          <span className="text-base leading-none">🃏</span>
          {card}
        </span>
      ))}
    </div>
  )
}
