
"use client";

import styles from "./page.module.css";

const objectives = [
  {
    number: "01",
    title: "Se rencontrer",
    description:
      "Faire connaissance avec les membres de la communauté.",
  },
  {
    number: "02",
    title: "S'inspirer",
    description:
      "Partager ses expériences et découvrir d'autres regards.",
  },
  {
    number: "03",
    title: "Construire des liens",
    description:
      "Identifier des envies communes pour la suite.",
  },
];

export default function EventDetailsPage() {
  return (
    <main className={styles.page}>
      <div className={styles.contextContent}>
        {/* Section 1 : Introduction */}
        <section className={styles.card}>
          <p className={styles.subtitle}>
            LE SENS DE CETTE RENCONTRE
          </p>

          <h2 className={styles.title}>
            Faire communauté, tout simplement
          </h2>

          <p className={styles.description}>
            À l’automne, prenons le temps de nous retrouver.
            Cette rencontre est une invitation à faire connaissance,
            à partager nos expériences et à imaginer la suite ensemble.
          </p>
        </section>

        {/* Section 2 : Pourquoi nous réunir */}
        <section className={styles.card}>
          <h2 className={styles.title}>
            Pourquoi nous réunir ?
          </h2>

          <p className={styles.description}>
            Derrière chaque projet, il y a des personnes et des idées.
            Nous souhaitons créer un cadre accueillant où chacun peut
            prendre la parole, écouter d’autres points de vue et
            tisser des liens au-delà de cette soirée.
          </p>
        </section>

        {/* Section 3 : Les objectifs */}
        <section className={styles.card}>
          <h2 className={styles.title}>
            Trois objectifs pour cette soirée
          </h2>

          <div className={styles.objectives}>
            {objectives.map((objective) => (
              <article
                key={objective.number}
                className={styles.objective}
              >
                <span className={styles.number}>
                  {objective.number}
                </span>

                <h3 className={styles.objectiveTitle}>
                  {objective.title}
                </h3>

                <p className={styles.objectiveDescription}>
                  {objective.description}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
