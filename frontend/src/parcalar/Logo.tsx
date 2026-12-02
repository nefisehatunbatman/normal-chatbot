import type { Ref } from 'react'
import { marka } from '../marka'

export function Logo({ ref }: { ref?: Ref<HTMLElement> }) {
  return marka.logo ? (
    <img className="logo" ref={ref as Ref<HTMLImageElement>} src={marka.logo} alt={marka.firma} />
  ) : (
    <strong className="logo" ref={ref}>
      {marka.firma}
    </strong>
  )
}
