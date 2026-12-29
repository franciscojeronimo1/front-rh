import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Primeiro acesso | Sistema CGS",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default function ConviteLayout({ children }: { children: React.ReactNode }) {
  return children
}
