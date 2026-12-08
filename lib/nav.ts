/**
 * Every page in the site, in one place, in four tiers: front (header), go deeper (under More),
 * reference (footer only) and lab (no links). The header nav, the footer and the 404 page all read this list.
 * Items without an href are planned pages: shown greyed out with their roadmap batch.
 */
export interface NavItem {
  label: string;
  href?: string;
  batch?: string; // roadmap batch for planned pages
  /** Shown under "More" in the header. */
  more?: boolean;
  /** Section heading inside the More menu. */
  group?: 'Go deeper';
  /** Reference pages: linked from the footer only, not from the header. */
  footerOnly?: boolean;
  /** Experimental pages: no menu or footer link. Reachable by address, dated, and outside the monthly source check. */
  lab?: boolean;
}

/** The day the Lab pages were frozen: they left the menu and the monthly source check on this date. */
export const LAB_FROZEN = '2026-12-03';

export const NAV_ITEMS: NavItem[] = [
  // Front: the story in the order a visitor needs it. The score, this month's update, proof it can be done,
  // and what countries are doing. NextStep follows the same order.
  { label: 'Dashboard', href: '/' },
  { label: 'Brief', href: '/report' },
  { label: 'Solved', href: '/solved' },
  { label: 'Policies', href: '/policies' },
  // Go deeper: under "More" in the header.
  { group: 'Go deeper', label: 'Funding', href: '/funding', more: true },
  { group: 'Go deeper', label: 'Levers', href: '/levers', more: true },
  { group: 'Go deeper', label: 'Forecasts', href: '/forecasts', more: true },
  { group: 'Go deeper', label: 'What if', href: '/what-if', more: true },
  // Back under More on 7 Dec 2026: visitors ask where the data comes from, and this page answers it.
  { group: 'Go deeper', label: 'Methodology', href: '/methodology', more: true },
  { group: 'Go deeper', label: 'Data', href: '/data', more: true },
  // Reference: footer only.
  { label: 'Change log', href: '/changelog', footerOnly: true },
  { label: 'Not covered yet', href: '/not-covered', footerOnly: true },
  // Lab: experimental, no links.
  { label: 'Priorities', href: '/priorities', lab: true },
  { label: 'Promises', href: '/promises', lab: true },
];

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
