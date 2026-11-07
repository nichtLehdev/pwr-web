import PublicPage from "@/app/_components/general/public-page";
import { Note } from "@/app/_components/programmheft/note";
import {
  PageSection,
  Split,
} from "@/app/_components/programmheft/page-section";
import { Heading } from "@/app/_components/programmheft/section-head";
import { GameHub, GameRows } from "./_components/game-hub";
import { InstallHintCard } from "./_components/install-hint-card";
import { OfflineReadyCard } from "./_components/offline-ready-card";
import { StatsSyncRunner } from "./_components/stats-sync-runner";
import { ProfilesProvider } from "./_components/profiles";
import { LeagueCard, WeeklyTasksCard } from "./_components/league";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Spiele & Übungen",
  description:
    "Interaktive Übungen des Posaunenwerks Rheinland: Noten lesen, Griffe, Rhythmus, Notenwaage und Choräle-Raten — kostenlos im Browser spielen.",
  path: "/spiele",
});

export default function SpielePage() {
  return (
    <PublicPage
      title="Spiele"
      heroTitle="Spiele & Übungen"
      breadcrumbs={[{ label: "Start", href: "/" }, { label: "Spiele" }]}
      description={
        <p>
          Kleine interaktive Übungen zum Mitmachen — ohne Anmeldung, direkt im
          Browser.
        </p>
      }
    >
      <PageSection>
        <ProfilesProvider>
          <GameHub />
          <LeagueCard />
          <WeeklyTasksCard />
          <Note tone="info" className="mb-8">
            Alle Spiele befinden sich derzeit in einer frühen Entwicklungsphase
            und können sich noch ändern. Schwierigkeitsstufen werden später
            angepasst.
          </Note>
          <InstallHintCard />
          <OfflineReadyCard />
          <StatsSyncRunner />

          <div className="mt-10">
            <Split
              head={<Heading id="angebote-heading">Angebote</Heading>}
              bodyClassName="mt-8"
            >
              <GameRows labelledBy="angebote-heading" />
            </Split>
          </div>
        </ProfilesProvider>
      </PageSection>
    </PublicPage>
  );
}
