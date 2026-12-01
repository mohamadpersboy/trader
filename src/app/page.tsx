import { Suspense } from "react";

import { DbStatusCard, DbStatusFallback } from "@/components/DbStatusCard";
import { Hero } from "@/components/Hero";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <Hero>
        <Suspense fallback={<DbStatusFallback />}>
          <DbStatusCard />
        </Suspense>
      </Hero>
    </main>
  );
}
