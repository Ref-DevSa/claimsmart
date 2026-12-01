import { Outlet } from "react-router";
import { FictionalBanner } from "../components/FictionalBanner";
import { Header } from "../components/Header";
import { OfflineBanner } from "../components/OfflineBanner";

/** Every screen: fictional-data banner (BR18), header, offline banner, then the page. */
export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <FictionalBanner />
      <Header />
      <OfflineBanner />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
