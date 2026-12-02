import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Sohbet } from './Sohbet'

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
})

it('ilk parçayı Markdown olarak gösterir, kullanıcıyı aşağı zorlamaz ve Durdur ile akışı iptal eder', async () => {
  let denetleyici!: ReadableStreamDefaultController<Uint8Array>
  let sinyal: AbortSignal | null | undefined
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      denetleyici = controller
    },
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit) => {
      sinyal = init.signal
      sinyal?.addEventListener('abort', () => denetleyici.error(sinyal?.reason), { once: true })
      return new Response(body)
    }),
  )

  const { container } = render(
    <Sohbet
      gizli={false}
      kullanici={null}
      sayfa={vi.fn<(ad: string) => void>()}
      bildir={vi.fn<(metin: string) => void>()}
    />,
  )
  const akis = container.querySelector<HTMLDivElement>('.akis')!
  let yukseklik = 500
  Object.defineProperties(akis, {
    scrollHeight: { get: () => yukseklik },
    clientHeight: { value: 200 },
  })

  fireEvent.change(screen.getByRole('textbox', { name: 'Soru' }), { target: { value: 'Soru?' } })
  fireEvent.click(screen.getByRole('button', { name: 'Gönder' }))
  expect(screen.getByRole('status').textContent).toBe('Cevap hazırlanıyor')

  const kodlayici = new TextEncoder()
  async function parca(text: string) {
    await act(async () => denetleyici.enqueue(kodlayici.encode(JSON.stringify({ type: 'delta', text }) + '\n')))
  }

  yukseklik = 600
  await parca('**Kısmi yanıt**')
  expect(screen.getByText('Kısmi yanıt').tagName).toBe('STRONG')
  expect(screen.queryByText('Cevap hazırlanıyor')).toBeNull()
  expect(akis.scrollTop).toBe(600)

  akis.scrollTop = 100
  fireEvent.scroll(akis)
  yukseklik = 700
  await parca('\nİkinci satır.')
  expect(akis.scrollTop).toBe(100)

  akis.scrollTop = 500
  fireEvent.scroll(akis)
  yukseklik = 800
  await parca('\nSon parça.')
  expect(akis.scrollTop).toBe(800)

  fireEvent.click(screen.getByRole('button', { name: 'Durdur' }))
  expect(sinyal?.aborted).toBe(true)
  expect(await screen.findByText('Soru durduruldu.')).toBeTruthy()
  expect(screen.getByText('Kısmi yanıt')).toBeTruthy()
  expect(container.querySelector('[data-durum="tamam"]')).toBeNull()
  expect(localStorage.getItem('normal-chatbot-conversations')).toBeNull()
})
