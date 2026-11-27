/**
 * Chrome-less shell for screens used standing up: no sidebar, no bottom nav, no page header.
 * Everything the coach needs is on one screen, because every extra tap competes with watching
 * the athletes.
 */
export default function MarkLayout({ children }: { children: React.ReactNode }) {
  return <div className="bg-background min-h-svh">{children}</div>
}
