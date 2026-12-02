const YOL = {
  arti: ['0 0 14 14', 14, 'M5.5 0h3v5.5H14v3H8.5V14h-3V8.5H0v-3h5.5z'],
  yukari: ['0 0 12 8', 12, 'M6 0l6 6-1.8 1.8L6 3.6 1.8 7.8 0 6z'],
  gonder: ['0 0 16 18', 16, 'M8 0l8 8-2.1 2.1-4.4-4.4V18h-3V5.7L2.1 10.1 0 8z'],
  indir: ['0 0 16 18', 16, 'M6.5 0h3v8.3l3.4-3.4L15 7l-7 7-7-7 2.1-2.1 3.4 3.4zM0 15h16v3H0z'],
  liste: ['0 0 20 16', 20, 'M0 0h20v3H0zM0 6.5h20v3H0zM0 13h20v3H0z'],
} as const

export function Ikon({ ad }: { ad: keyof typeof YOL }) {
  const [kutu, en, d] = YOL[ad]
  return (
    <svg viewBox={kutu} width={en} aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
