const BARS = 9

export default function WaveformAnimation() {
  return (
    <div className="flex items-center justify-center gap-1 h-14">
      {Array.from({ length: BARS }, (_, i) => (
        <div
          key={i}
          className="wave-bar"
          style={{
            height: '40px',
            animationName: 'waveBar',
            animationDuration: '1.2s',
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
    </div>
  )
}
