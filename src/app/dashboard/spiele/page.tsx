"use client";

import { useMemo } from "react";
import { EyeOff, Gamepad2, Undo2 } from "lucide-react";
import { api, type RouterOutputs } from "@/trpc/react";
import { DashboardPage } from "@/app/_components/dashboard";
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableColumn,
} from "@/app/_components/ui/data-table";
import { useToast } from "@/app/_components/ui/toast";
import { scoreUnit, variantLabel } from "@/app/spiele/_lib/board-labels";
import { GAMES } from "@/app/spiele/_lib/games";
import { tierName } from "@/app/spiele/_lib/leagues";
import { formatBerlin } from "@/lib/berlin-time";
import { PERMISSIONS } from "@/lib/permissions";
import { usePermissions } from "@/lib/use-permissions";

type Entry = RouterOutputs["gameModeration"]["list"][number];

const column = createDataTableColumnHelper<Entry>();

function areaLabel(entry: Entry): string {
  if (entry.source === "league") return "Wochenliga";
  return GAMES.find((g) => g.slug === entry.game)?.title ?? entry.game;
}

function listLabel(entry: Entry): string {
  return entry.source === "league"
    ? `Gruppe ${entry.group}, ${tierName(entry.tier)}`
    : variantLabel(entry.game, entry.variant);
}

function scoreLabel(entry: Entry): string {
  return `${entry.score} ${entry.source === "league" ? "XP" : scoreUnit(entry.game)}`;
}

const statusLabel = (entry: Entry) =>
  entry.hidden ? "Ausgeblendet" : "Sichtbar";

function ToggleButton({
  entry: { source, key, hidden, name },
  busy,
  onToggle,
}: {
  entry: Entry;
  busy: boolean;
  onToggle: (input: Pick<Entry, "source" | "key" | "hidden">) => void;
}) {
  const Icon = hidden ? Undo2 : EyeOff;
  const label = hidden ? "Wieder zeigen" : "Ausblenden";
  return (
    <button
      type="button"
      disabled={busy}
      aria-label={`${name}: ${label}`}
      onClick={() => onToggle({ source, key, hidden: !hidden })}
      className="text-ink hover:bg-rule/25 dark:text-night-text dark:hover:bg-night-raised inline-flex min-h-11 items-center gap-2 px-3 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-50"
    >
      <Icon className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}

export default function DashboardGamesPage() {
  const toast = useToast();
  const utils = api.useUtils();
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();
  const canModerate = hasPermission(PERMISSIONS.USERS_MANAGE);
  const entries = api.gameModeration.list.useQuery(undefined, {
    enabled: canModerate,
  });
  const { mutate, isPending, variables } =
    api.gameModeration.setHidden.useMutation({
      onSuccess: async ({ hidden }) => {
        await utils.gameModeration.list.invalidate();
        toast.success(
          hidden ? "Eintrag ausgeblendet" : "Eintrag wieder sichtbar",
        );
      },
      onError: (error) => toast.error("Fehler: " + error.message),
    });
  const busyKey = isPending ? variables.key : null;

  const columns = useMemo<DataTableColumn<Entry>[]>(
    () =>
      column.columns([
        column.accessor((entry) => entry.name, {
          id: "name",
          header: "Spielname",
          enableColumnFilter: false,
          meta: { alwaysVisible: true },
        }),
        column.accessor(areaLabel, {
          id: "area",
          header: "Liste",
          meta: { filterVariant: "set" },
          cell: ({ row }) => (
            <>
              {areaLabel(row.original)}
              <span className="text-dark dark:text-night-muted block text-sm">
                {listLabel(row.original)}
              </span>
            </>
          ),
        }),
        column.accessor((entry) => entry.score, {
          id: "score",
          header: "Wert",
          meta: { filterVariant: "number", label: "Wert" },
          cell: ({ row }) => (
            <span className="tabular-nums">{scoreLabel(row.original)}</span>
          ),
        }),
        column.accessor((entry) => entry.at, {
          id: "at",
          header: "Seit",
          enableColumnFilter: false,
          meta: { cellClassName: "tabular-nums" },
          cell: ({ getValue }) => formatBerlin(getValue(), "datumUhrzeit"),
        }),
        column.accessor(statusLabel, {
          id: "status",
          header: "Status",
          meta: { filterVariant: "set" },
        }),
        column.display({
          id: "actions",
          header: "Aktion",
          meta: { align: "right", label: "Aktion" },
          cell: ({ row }) => (
            <ToggleButton
              entry={row.original}
              busy={busyKey === row.original.key}
              onToggle={mutate}
            />
          ),
        }),
      ]),
    [busyKey, mutate],
  );

  if (!permissionsLoading && !canModerate) {
    return (
      <DashboardPage title="Spiele">
        <p className="text-dark dark:text-night-muted">
          Du hast keine Berechtigung, diese Seite zu sehen.
        </p>
      </DashboardPage>
    );
  }

  return (
    <DashboardPage
      title="Spiele"
      description="Auffällige Einträge aus Wochenligen und Bestenlisten nehmen. Die spielende Person sieht ihren Fortschritt weiterhin."
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Spiele" },
      ]}
    >
      {entries.isError ? (
        <p role="alert" className="text-ink dark:text-night-text">
          Die Einträge lassen sich gerade nicht laden.
        </p>
      ) : (
        <DataTable
          data={entries.data}
          columns={columns}
          getRowId={(entry) => entry.key}
          isLoading={entries.isLoading || permissionsLoading}
          rowNoun={["Eintrag", "Einträge"]}
          searchPlaceholder="Spielname suchen…"
          initialSorting={[{ id: "score", desc: true }]}
          renderMobileRow={(entry) => (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-ink dark:text-night-text font-semibold">
                  {entry.name}
                  {entry.hidden && (
                    <span className="font-normal"> (ausgeblendet)</span>
                  )}
                </p>
                <p className="text-dark dark:text-night-muted text-sm">
                  {areaLabel(entry)}, {listLabel(entry)}
                </p>
                <p className="text-ink dark:text-night-text text-sm tabular-nums">
                  {scoreLabel(entry)}
                </p>
              </div>
              <ToggleButton
                entry={entry}
                busy={busyKey === entry.key}
                onToggle={mutate}
              />
            </div>
          )}
          emptyState={
            <span className="text-dark dark:text-night-muted flex flex-col items-center gap-2">
              <Gamepad2 className="h-8 w-8" aria-hidden />
              Noch keine Einträge.
            </span>
          }
        />
      )}
    </DashboardPage>
  );
}
