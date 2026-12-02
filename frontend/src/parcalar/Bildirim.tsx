/** Ekranın altındaki kısa bilgi kutusu; boşsa hiçbir şey çizmez. */
export function Bildirim({ metin }: { metin: string }) {
  if (!metin) return null
  return (
    <div className="bildirim" role="status">
      {metin}
    </div>
  )
}
