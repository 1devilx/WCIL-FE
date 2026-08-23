import Link from "next/link";

import { SiteHeader } from "@/shared/components/SiteHeader/SiteHeader";
import { ROUTES } from "@/shared/constants/routes";

import styles from "./page.module.css";

const examples = [
  { name: "Jumeirah Village Circle", match: 91, detail: "Balanced value and lifestyle" },
  { name: "Arjan", match: 86, detail: "Quiet and budget-conscious" },
  { name: "Dubai Sports City", match: 80, detail: "Active and practical" },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>A clearer way to plan life in Dubai</p>
            <h1>Find the Dubai neighbourhood that fits the way you live.</h1>
            <p className={styles.lead}>Compare the everyday trade-offs around cost, commute, transport, household needs and lifestyle—then focus on the places that make sense for you.</p>
            <div className={styles.actions}>
              <Link className={styles.primaryButton} href={ROUTES.quiz}>Find my area <span aria-hidden="true">→</span></Link>
              <a className={styles.secondaryButton} href="#example">See an example</a>
            </div>
            <ul className={styles.trustList} aria-label="Service highlights">
              <li><span aria-hidden="true">✓</span> Free to use</li>
              <li><span aria-hidden="true">✓</span> No account needed</li>
              <li><span aria-hidden="true">✓</span> Income optional</li>
              <li><span aria-hidden="true">✓</span> Results in about 60 seconds</li>
            </ul>
          </div>
          <div className={styles.preview} aria-label="Example recommendation preview">
            <div className={styles.previewHeader}>
              <span>Example match</span>
              <strong>91%</strong>
            </div>
            <h2>Jumeirah Village Circle</h2>
            <p>Balances the example&apos;s cost, commute and day-to-day lifestyle priorities.</p>
            <div className={styles.metrics}>
              <span><small>Commute</small>Good</span>
              <span><small>Lifestyle</small>Strong</span>
              <span><small>Car</small>Recommended</span>
            </div>
            <div className={styles.demoNotice}>Illustrative demo result</div>
          </div>
        </section>

        <section className={styles.how} aria-labelledby="how-heading">
          <p className={styles.eyebrow}>How it works</p>
          <h2 id="how-heading">Turn everyday priorities into a clearer decision</h2>
          <div className={styles.steps}>
            <article><span>1</span><h3>Tell us how you live</h3><p>Share what matters about your budget, work, transport, household and lifestyle.</p></article>
            <article><span>2</span><h3>We compare neighbourhoods</h3><p>Our transparent model weighs affordability, commute, transport and fit.</p></article>
            <article><span>3</span><h3>Get your matches</h3><p>See where to focus your search, why each area fits and what to consider.</p></article>
          </div>
        </section>

        <section className={styles.example} id="example" aria-labelledby="example-heading">
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>Example only</p><h2 id="example-heading">See what daily life could look like</h2></div>
            <p>Every match explains the practical fit and a realistic trade-off. Your own results will depend on your answers.</p>
          </div>
          <div className={styles.exampleGrid}>
            {examples.map((example, index) => (
              <article className={styles.exampleCard} key={example.name}>
                <span className={styles.rank}>#{index + 1}</span>
                <strong className={styles.match}>{example.match}% <small>match</small></strong>
                <h3>{example.name}</h3>
                <p>{example.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
