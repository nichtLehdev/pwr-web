import { Suspense } from "react";
import type { Metadata } from "next";
import { ChoirPractice } from "../_components/choir-practice";

export const metadata: Metadata = {
  title: "Choräle üben",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ChoirPractice />
    </Suspense>
  );
}
