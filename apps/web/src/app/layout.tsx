import type { Metadata } from "next";
import { Navigation } from "../components/navigation";
import "./globals.css";
export const metadata: Metadata = {
  title: "NOMAD · Expedition console",
  description: "Scientific expedition assistance platform",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-graphite antialiased">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Navigation />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
