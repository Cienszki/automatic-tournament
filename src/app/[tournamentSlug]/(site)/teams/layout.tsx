// S12's view keeps the width and the room the old navbar's page gave it (TournamentChrome's <main>)
// until its place's package replaces the view (WP-09c Terminarz, WP-09e Drużyny).
export default function S12ViewLayout({ children }: { children: React.ReactNode }) {
  return <div className="container mx-auto px-4 py-8">{children}</div>;
}
