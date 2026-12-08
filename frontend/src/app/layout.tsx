import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reserva Hub",
  description: "Reserve salas, equipamentos e estações de trabalho da equipe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
