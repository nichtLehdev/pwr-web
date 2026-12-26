"use client";

import dynamic from "next/dynamic";
import type { MelodyStaffProps } from "./melody-staff";

const MelodyStaff = dynamic(
  () => import("./melody-staff").then((m) => ({ default: m.MelodyStaff })),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[104px] items-center justify-center">
        <p className="text-dark dark:text-night-muted text-sm">
          Noten werden geladen…
        </p>
      </div>
    ),
  },
);

export function MelodyStaffLoader(props: MelodyStaffProps) {
  return <MelodyStaff {...props} />;
}
