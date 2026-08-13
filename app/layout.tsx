import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Blueprint AI",
  description: "Plan product architecture, screen flows, contextual designs, and implementation-ready API stacks.",
  icons: { icon: "/brand/blueprint-ai-logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
