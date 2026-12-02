import { createRoot } from 'react-dom/client'
import '@fontsource-variable/albert-sans/index.css'
import './stil.css'
import './hesap.css'
import './veri.css'
import './yonetim.css'
import './giris.css'
import './hareket.css'
import './cevap.css'
import './grafik.css'
import './marka.css'
import { App } from './App'
import { markaYukle } from './marka'
import { HataSiniri } from './parcalar/HataSiniri'
import { kayitliTema } from './tercih'

kayitliTema()

// Renkler hazır olsun diye kısa süre beklenir; gelmezse uygulama yine açılır.
Promise.race([markaYukle(), new Promise((f) => setTimeout(f, 2000))]).then(() => {
  createRoot(document.getElementById('root')!).render(
    <HataSiniri>
      <App />
    </HataSiniri>,
  )
})
