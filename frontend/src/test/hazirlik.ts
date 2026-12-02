import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom'da olmayan tarayıcı parçaları: tema ve hareket kodu bunları açılışta okur.
if (!window.matchMedia) {
  window.matchMedia = (sorgu: string) =>
    ({
      matches: false,
      media: sorgu,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}
if (!window.ResizeObserver) {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

afterEach(() => cleanup())
