import { notFound } from "next/navigation";

import { demoNeighbourhoods } from "@/features/recommendations/data/demo-neighbourhoods";
import { SiteHeader } from "@/shared/components/SiteHeader/SiteHeader";

import styles from "./area.module.css";

export function generateStaticParams() {
  return demoNeighbourhoods.map(({ slug }) => ({ slug }));
}

export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = demoNeighbourhoods.find((item) => item.slug === slug);
  if (!area) notFound();

  return <><SiteHeader /><main className={styles.page}><div className={styles.demo}>Demo neighbourhood profile · Updated {area.lastUpdated}</div><p className={styles.eyebrow}>Dubai neighbourhood</p><h1>{area.name}</h1><p className={styles.lead}>{area.description}</p><dl className={styles.stats}><div><dt>Public transport</dt><dd>{area.publicTransportScore}/10</dd></div><div><dt>Walkability</dt><dd>{area.walkabilityScore}/10</dd></div><div><dt>Family fit</dt><dd>{area.familyScore}/10</dd></div><div><dt>Car dependency</dt><dd>{area.carDependency}</dd></div></dl><div className={styles.columns}><section><h2>Best for</h2><ul>{area.bestFor.map((item) => <li key={item}>{item}</li>)}</ul></section><section className={styles.consider}><h2>Things to consider</h2><ul>{area.watchOutFor.map((item) => <li key={item}>{item}</li>)}</ul></section></div></main></>;
}
