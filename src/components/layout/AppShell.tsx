"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LocationSearch } from "@/components/LocationSearch";

type NavItem = {
  href: string;
  label: string;
  icon: string;
};

const DESKTOP_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: "⌂" },
  { href: "/forecast", label: "Forecast", icon: "◷" },
  { href: "/maps", label: "Maps", icon: "⌖" },
  { href: "/insights", label: "Insights", icon: "▥" },
  { href: "/saved", label: "Saved Locations", icon: "☆" },
  { href: "/alerts", label: "Alerts", icon: "◉" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

const MOBILE_ITEMS: NavItem[] = [
  DESKTOP_ITEMS[0],
  DESKTOP_ITEMS[1],
  DESKTOP_ITEMS[2],
  DESKTOP_ITEMS[4],
];

const MORE_ITEMS = [DESKTOP_ITEMS[3], DESKTOP_ITEMS[5], DESKTOP_ITEMS[6]];

function isItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/forecast") {
    return pathname === "/forecast" || pathname.startsWith("/weather/");
  }
  return pathname === href || pathname.startsWith(href + "/");
}

function pageTitle(pathname: string): string {
  if (pathname === "/") return "Home";
  if (pathname === "/forecast" || pathname.startsWith("/weather/")) return "Forecast";
  const match = DESKTOP_ITEMS.find((item) =>
    item.href !== "/" && (pathname === item.href || pathname.startsWith(item.href + "/"))
  );
  return match?.label ?? "Cloudmine";
}

function BrandMark() {
  return (
    <span className="cloudmine-mark" aria-hidden="true">
      <svg viewBox="0 0 36 36" focusable="false">
        <path d="M8.2 21.8c0-3.1 2.5-5.6 5.6-5.6.8-3.7 4.1-6.4 8-6.4 4.5 0 8.2 3.7 8.2 8.2 2.2.5 3.8 2.4 3.8 4.7 0 2.7-2.2 4.9-4.9 4.9H13.8c-3.1 0-5.6-2.5-5.6-5.6Z" />
        <path d="M10.5 30h15" />
      </svg>
    </span>
  );
}

function DesktopNavLink({
  item,
  pathname,
  collapsed,
}: {
  item: NavItem;
  pathname: string;
  collapsed: boolean;
}) {
  const active = isItemActive(pathname, item.href);
  return (
    <Link
      className={"sidebar-link" + (active ? " is-active" : "")}
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
    >
      <span className="nav-icon" aria-hidden="true">{item.icon}</span>
      <span className="nav-label">{item.label}</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreIsActive = MORE_ITEMS.some((item) => isItemActive(pathname, item.href));

  return (
    <div className={"app-shell" + (collapsed ? " is-sidebar-collapsed" : "")}>
      <aside className="desktop-sidebar" aria-label="Cloudmine workspace">
        <div className="sidebar-brand-row">
          <Link href="/" className="sidebar-brand" aria-label="Cloudmine home">
            <BrandMark />
            <span className="sidebar-brand-copy">
              <strong>cloudmine</strong>
              <small>WEATHER, WITH CONTEXT</small>
            </span>
          </Link>
          <button
            className="sidebar-collapse"
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
            {collapsed ? "›" : "‹"}
          </button>
        </div>

        <p className="sidebar-section-label">WORKSPACE</p>
        <nav className="sidebar-navigation" aria-label="Primary navigation">
          {DESKTOP_ITEMS.map((item) => (
            <DesktopNavLink
              key={item.href}
              item={item}
              pathname={pathname}
              collapsed={collapsed}
            />
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-region"><span aria-hidden="true" /> PHILIPPINES FIRST</span>
          <p>Clear forecasts. Better context.</p>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="app-page-heading">
            <span className="app-context-label">CLOUDMINE / WEATHER WORKSPACE</span>
            <h1>{pageTitle(pathname)}</h1>
          </div>
          {pathname !== "/" ? (
            <div className="app-header-search">
              <LocationSearch />
            </div>
          ) : null}
        </header>
        <div className="app-content">{children}</div>
      </div>

      <nav className="mobile-navigation" aria-label="Mobile navigation">
        {MOBILE_ITEMS.map((item) => {
          const active = isItemActive(pathname, item.href);
          return (
            <Link
              className={"mobile-nav-link" + (active ? " is-active" : "")}
              href={item.href}
              key={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => setMoreOpen(false)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label === "Saved Locations" ? "Saved" : item.label}</span>
            </Link>
          );
        })}
        <div className="mobile-more-wrap">
          <button
            className={"mobile-nav-link mobile-more-button" + ((moreIsActive || moreOpen) ? " is-active" : "")}
            type="button"
            onClick={() => setMoreOpen((value) => !value)}
            aria-expanded={moreOpen}
            aria-controls="mobile-more-menu"
          >
            <span className="nav-icon" aria-hidden="true">•••</span>
            <span>More</span>
          </button>
          {moreOpen ? (
            <div className="mobile-more-menu" id="mobile-more-menu">
              {MORE_ITEMS.map((item) => {
                const active = isItemActive(pathname, item.href);
                return (
                  <Link
                    className={"mobile-more-link" + (active ? " is-active" : "")}
                    href={item.href}
                    key={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMoreOpen(false)}
                  >
                    <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
      </nav>
    </div>
  );
}
