import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "FinTrack — Company cash tracker",
  description: "Record company cash accounts and opening balances.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
