import { notFound } from "next/navigation";

import { demoNeighbourhoods } from "@/features/recommendations/data/demo-neighbourhoods";

import { AreaDetailClient } from "./AreaDetailClient";

export function generateStaticParams() {
  return demoNeighbourhoods.map(({ slug }) => ({ slug }));
}

export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = demoNeighbourhoods.find((item) => item.slug === slug);
  if (!area) notFound();

  return <AreaDetailClient area={area} />;
}
