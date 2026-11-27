import type { ReactNode } from 'react';
import { BookOpen, Grid2x2, Home, Layers, Mail } from 'lucide-react';

export type RoutePath =
  | '/'
  | '/gallery'
  | '/collections'
  | '/about'
  | '/enquire'
  | '/artist'
  | `/artwork/${string}`
  | `/collections/${string}`;

interface LayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: ReactNode;
}

export function Layout({ currentPath, onNavigate, children }: LayoutProps) {
  const isRouteActive = (prefix: string) => {
    if (prefix === '/') return currentPath === '/';
    if (prefix === '/artist') {
      return (
        currentPath === '/artist' ||
        currentPath.startsWith('/artist/') ||
        currentPath === '/admin' ||
        currentPath.startsWith('/admin/')
      );
    }
    return currentPath === prefix || currentPath.startsWith(prefix + '/');
  };

  const desktopLinks = [
    { label: 'Gallery', path: '/gallery' },
    { label: 'Collections', path: '/collections' },
    { label: 'About', path: '/about' },
    { label: 'Artist', path: '/artist' },
  ];

  const mobileTabs = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Gallery', path: '/gallery', icon: Grid2x2 },
    { label: 'Exhibitions', path: '/collections', icon: Layers },
    { label: 'About', path: '/about', icon: BookOpen },
    { label: 'Enquire', path: '/enquire', icon: Mail },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F7F2] text-[#161513]">
      {/* Desktop Top Navigation — 3-Zone Contract */}
      <header className="hidden md:block sticky top-0 z-30 border-b border-[#E3DDD2] bg-[#F9F7F2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-8 px-6 lg:px-10">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="font-editorial text-[1.3rem] font-medium tracking-[0.14em] text-[#161513] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161513]"
          >
            THE LIVING GALLERY
          </a>

          <nav aria-label="Primary" className="flex items-center gap-9">
            {desktopLinks.map((item) => {
              const active = isRouteActive(item.path);
              return (
                <a
                  key={item.path}
                  href={item.path}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.path);
                  }}
                  className={`py-2 text-xs font-medium tracking-[0.14em] uppercase transition-colors whitespace-nowrap shrink-0 border-b ${
                    active
                      ? 'border-[#161513] text-[#161513]'
                      : 'border-transparent text-[#6A6359] hover:text-[#161513]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/enquire')}
              className="min-h-[42px] bg-[#161513] px-5 py-2 text-xs font-medium tracking-[0.14em] uppercase text-[#F9F7F2] transition-colors hover:bg-[#33302B] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] focus-visible:ring-offset-2"
            >
              Enquire
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Top Bar (<= 52px) */}
      <header className="md:hidden sticky top-0 z-30 border-b border-[#E3DDD2] bg-[#F9F7F2]/95 backdrop-blur-sm">
        <div className="flex h-[52px] items-center justify-between px-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="font-editorial text-base font-medium tracking-[0.12em] text-[#161513] whitespace-nowrap shrink-0"
          >
            THE LIVING GALLERY
          </a>
          <a
            href="/artist"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/artist');
            }}
            className={`min-h-[44px] flex items-center px-2 text-[11px] font-medium uppercase tracking-[0.12em] whitespace-nowrap shrink-0 ${
              isRouteActive('/artist')
                ? 'text-[#161513] underline underline-offset-4'
                : 'text-[#6A6359]'
            }`}
          >
            Artist
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Editorial Footer */}
      <footer className="border-t border-[#E3DDD2] bg-[#F2EEE6] pb-20 md:pb-0">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end">
            <div className="md:col-span-6">
              <p className="font-editorial text-2xl tracking-[0.12em] text-[#161513]">
                THE LIVING GALLERY
              </p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5D574F]">
                Official exhibition archive, collections, and private acquisition enquiries for visual artist Kojo Appiah Oppong.
              </p>
            </div>

            <div className="md:col-span-6 flex flex-wrap items-center gap-x-7 gap-y-2 md:justify-end text-xs font-medium uppercase tracking-[0.12em] text-[#5D574F]">
              <button
                type="button"
                onClick={() => onNavigate('/gallery')}
                className="min-h-[44px] hover:text-[#161513] transition-colors whitespace-nowrap"
              >
                Gallery
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/collections')}
                className="min-h-[44px] hover:text-[#161513] transition-colors whitespace-nowrap"
              >
                Collections
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="min-h-[44px] hover:text-[#161513] transition-colors whitespace-nowrap"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/enquire')}
                className="min-h-[44px] hover:text-[#161513] transition-colors whitespace-nowrap"
              >
                Enquire
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/artist')}
                className="min-h-[44px] hover:text-[#161513] transition-colors whitespace-nowrap"
              >
                Artist Portal
              </button>
            </div>
          </div>

          <div className="mt-10 border-t border-[#DED8CC] pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#706A60]">
            <p>© {new Date().getFullYear()} THE LIVING GALLERY · Kojo Appiah Oppong</p>
            <p>Private viewings and acquisition correspondence managed directly by the studio.</p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb-Zone Navigation (<= 56px + safe area) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#E3DDD2] bg-[#F9F7F2]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isRouteActive(tab.path);
            return (
              <button
                key={tab.path}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(tab.path)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#161513]' : 'text-[#706A60]'
                }`}
              >
                <Icon className="h-[18px] w-[18px] stroke-[1.5]" aria-hidden="true" />
                <span className={`text-[10px] tracking-tight ${active ? 'font-semibold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
