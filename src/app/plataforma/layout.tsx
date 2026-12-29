import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Plataforma | Sistema CGS",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default function PlataformaLayout({ children }: { children: React.ReactNode }) {
  return children
}
