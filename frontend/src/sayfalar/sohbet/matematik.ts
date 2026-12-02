/** remark-math $$ ifadesini yalnız kendi satırındaysa blok (ortalı) çizer. */
const blok = (ifade: string) => `\n$$\n${ifade.trim()}\n$$\n`

/**
 * Modelin \( … \) ve \[ … \] ile yazdığı LaTeX ifadelerini remark-math'in
 * tanıdığı $ … $ ve $$ … $$ biçimine çevirir; tek satırdaki $$ … $$ blok olur.
 * Kod blokları ve satır içi kod olduğu gibi kalır.
 */
export function matematigiHazirla(metin: string): string {
  return metin
    .split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/)
    .map((parca, i) =>
      i % 2
        ? parca
        : parca
            .replace(/\$\$([\s\S]+?)\$\$/g, (_, ifade: string) => blok(ifade))
            .replace(/\\\[([\s\S]+?)\\\]/g, (_, ifade: string) => blok(ifade))
            .replace(/\\\(([\s\S]+?)\\\)/g, (_, ifade: string) => `$${ifade}$`),
    )
    .join('')
}
