import { etiketMetinleri } from './yetki'

export function Etiketler({ alanlar, hepsi }: { alanlar: string[]; hepsi: string[] }) {
  return (
    <span className="etiketler">
      {etiketMetinleri(alanlar, hepsi).map((a) => (
        <span key={a}>{a}</span>
      ))}
    </span>
  )
}
