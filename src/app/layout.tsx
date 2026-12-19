import { ClerkProvider } from "@clerk/nextjs";
import { dark, shadcn } from "@clerk/ui/themes";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Diggsfield",
  description: "Creative video studio",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark">
      <body>
        <ClerkProvider appearance={{ theme: [shadcn, dark] }}>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
