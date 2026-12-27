import { Suspense } from "react";
import type { Metadata } from "next";
import { ChoirPage } from "./_components/choir-page";

export const metadata: Metadata = {
  title: "Chor-Wettbewerb",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ChoirPage />
    </Suspense>
  );
}
