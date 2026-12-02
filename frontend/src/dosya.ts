export function dosyaIndir(icerik: Blob, ad: string) {
  const url = URL.createObjectURL(icerik)
  const a = document.createElement('a')
  a.href = url
  a.download = ad
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
