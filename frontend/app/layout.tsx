import type { Metadata } from "next";
import { Toaster } from "@/components/ui/Toaster";
import { fontVariableClasses } from "@/lib/fonts";
import { COLOR_MODE_SCRIPT } from "@/lib/useColorMode";
import "./globals.css";

export const metadata: Metadata = {
  title: "Typeform Builder",
  description: "Build beautiful, conversational forms and collect responses.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the inline script may add the `dark` class before React hydrates.
    <html lang="en" className={`${fontVariableClasses} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_SCRIPT }} />
      </head>
      <body className="min-h-full">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
