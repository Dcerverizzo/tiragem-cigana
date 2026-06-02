export default function MicButton({ isListening, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={isListening ? 'Parar gravação' : 'Iniciar gravação'}
      className={`
        relative w-28 h-28 rounded-full flex items-center justify-center
        transition-all duration-300 active:scale-90 select-none
        focus:outline-none focus:ring-4 focus:ring-purple-500/50
        ${isListening
          ? 'bg-red-600 shadow-[0_0_40px_rgba(220,38,38,0.7)]'
          : 'bg-purple-700 hover:bg-purple-600 shadow-[0_0_30px_rgba(124,58,237,0.5)] hover:shadow-[0_0_50px_rgba(124,58,237,0.7)]'
        }
      `}
    >
      {/* Pulse rings when listening */}
      {isListening && (
        <>
          <span
            className="absolute inset-0 rounded-full bg-red-500"
            style={{ animation: 'pulseRing 1.5s ease-out infinite' }}
          />
          <span
            className="absolute inset-0 rounded-full bg-red-500"
            style={{ animation: 'pulseRing 1.5s ease-out infinite', animationDelay: '0.5s' }}
          />
        </>
      )}

      {/* Microphone icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="white"
        className="relative z-10 w-12 h-12"
      >
        <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z" />
        <path d="M19 11a1 1 0 0 0-2 0 5 5 0 0 1-10 0 1 1 0 0 0-2 0 7 7 0 0 0 6 6.92V20H9a1 1 0 0 0 0 2h6a1 1 0 0 0 0-2h-2v-2.08A7 7 0 0 0 19 11z" />
      </svg>
    </button>
  )
}
