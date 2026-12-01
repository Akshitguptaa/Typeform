/**
 * Fonts available to the app and to form themes. next/font self-hosts them and exposes each as a
 * CSS variable; `theme.ts` maps a theme's font name to that variable.
 */
import { Inter, Lora, Playfair_Display, Poppins, Roboto_Mono, Space_Grotesk } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-poppins", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const robotoMono = Roboto_Mono({ subsets: ["latin"], variable: "--font-roboto-mono", display: "swap" });

/** Applied on <html> so every variable is defined app-wide. */
export const fontVariableClasses = [
  inter,
  playfair,
  lora,
  poppins,
  spaceGrotesk,
  robotoMono,
]
  .map((f) => f.variable)
  .join(" ");
