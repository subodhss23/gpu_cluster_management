import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { ThemeProvider } from "@/components/theme";

export const metadata: Metadata = {
  title: {
    default: "GOODPUT — Keep the fleet honest.",
    template: "%s · GOODPUT",
  },
  description:
    "A fleet-operations simulator for AI infrastructure. 2,240 GPUs, three sites, real failure modes. Take a shift.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3025"),
  openGraph: {
    title: "GOODPUT — Keep the fleet honest.",
    description:
      "A fleet-operations simulator for AI infrastructure. 2,240 GPUs, three sites, real failure modes.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0C0D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('goodput.theme')==='light'){document.documentElement.dataset.theme='light';document.documentElement.style.colorScheme='light';}}catch(e){}`,
          }}
        />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
