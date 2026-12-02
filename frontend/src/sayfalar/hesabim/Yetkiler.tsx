import type { Kullanici } from '../../api/tipler'

export function Yetkiler({ kullanici }: { kullanici: Kullanici }) {
  return (
    <>
      <p className="acik-metin">
        Asistan yalnızca görebildiğiniz alanlardan cevap verir. Ek yetki için sistem yöneticinize başvurun.
      </p>
      <ul className="satirlar">
        {kullanici.tumAlanlar.map((a) => {
          const gorur = kullanici.alanlar.includes(a)
          return (
            <li key={a}>
              {a}
              <span className={gorur ? 'durum' : 'durum kapali'}>{gorur ? 'Görebilir' : 'Kapalı'}</span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
