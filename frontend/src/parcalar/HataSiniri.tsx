import { Component, type ReactNode } from 'react'

interface Ozellik {
  children: ReactNode
  /** Değişince hata sıfırlanır; örneğin adres değişince sayfa yeniden denenir. */
  anahtar?: string
}

/**
 * Bir bölümde beklenmeyen bir hata olursa bütün ekran beyaza dönmez:
 * kullanıcı sade bir mesaj ve "Yeniden dene" görür. Hatanın ayrıntısı ekrana yazılmaz.
 */
export class HataSiniri extends Component<Ozellik, { hata: boolean; anahtar?: string }> {
  state = { hata: false, anahtar: this.props.anahtar }

  static getDerivedStateFromError() {
    return { hata: true }
  }

  static getDerivedStateFromProps(o: Ozellik, s: { hata: boolean; anahtar?: string }) {
    return o.anahtar === s.anahtar ? null : { hata: false, anahtar: o.anahtar }
  }

  render() {
    if (!this.state.hata) return this.props.children
    return (
      <div className="bekleme" role="alert">
        <p>Bu ekran açılırken bir sorun oldu. Verileriniz etkilenmedi.</p>
        <div className="dugmeler">
          <button className="dugme ana" onClick={() => this.setState({ hata: false })}>
            Yeniden dene
          </button>
          <a className="dugme" href="#sohbet" onClick={() => this.setState({ hata: false })}>
            Sohbete dön
          </a>
        </div>
      </div>
    )
  }
}
