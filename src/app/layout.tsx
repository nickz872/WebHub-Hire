import type { Metadata, Viewport } from "next";
import { UniverseTransition, TransitionLink } from "@/components/UniverseTransition";
import "./globals.css";

export const metadata: Metadata = {
  title: "WebHub Hire — Potential without limits.",
  description: "WebHub Hire connects hands-on talent with employers who value skills, potential, and initiative.",
  icons: { icon: "/assets/webhub-icon.svg" },
};
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f7f8fa",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <UniverseTransition>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <header className="shell top">
            <TransitionLink className="brand" href="/" aria-label="WebHub Hire home">
              <img src="/assets/webhub-icon.svg" width="38" height="38" alt="" />
              <span>WebHub <strong>Hire</strong></span>
            </TransitionLink>
            <nav aria-label="Main navigation">
              <TransitionLink href="/find-work" currentPage>Find work</TransitionLink>
              <TransitionLink href="/hire-talent" currentPage>Hire talent</TransitionLink>
            </nav>
          </header>
          <main id="main-content" className="shell" tabIndex={-1}>{children}</main>
          <footer className="shell footer">
            <span><b>WebHub Hire</b> · Part of WebHub.</span>
            <span>Launching soon</span>
          </footer>
        </UniverseTransition>
      </body>
    </html>
  );
}
