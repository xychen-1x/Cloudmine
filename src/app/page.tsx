import styles from "./home.module.css";
import { LocationSearch } from "@/components/LocationSearch";

export default function HomePage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-labelledby="home-hero-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>WEATHER, WITH CONTEXT</p>
          <h2 id="home-hero-title" className={styles.heroTitle}>
            Know your sky.
            <span>Plan your day.</span>
          </h2>
          <p className={styles.heroDescription}>
            Clear, location-aware forecasts for the places that make up your day — from major cities to your own barangay.
          </p>

          <div className={styles.searchPanel}>
            <span className={styles.searchLabel}>FIND YOUR PLACE</span>
            <LocationSearch />
            <p className={styles.searchHint}>Search a Philippine location. Choose a result to see its available weather information.</p>
          </div>
        </div>

        <div className={styles.atmosphere} aria-hidden="true">
          <div className={styles.atmosphereHalo} />
          <div className={styles.atmosphereOrbit} />
          <div className={styles.atmosphereSun} />
          <div className={styles.atmosphereCloud}>
            <span />
            <i />
          </div>
          <div className={styles.atmosphereHorizon} />
          <span className={styles.atmosphereSparkleOne}>✦</span>
          <span className={styles.atmosphereSparkleTwo}>✧</span>
          <span className={styles.atmosphereCaption}>A CLEARER VIEW OF THE DAY AHEAD</span>
        </div>
      </section>

      <section className={styles.outlook} aria-labelledby="outlook-title">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>BUILT AROUND YOUR LOCATION</p>
            <h2 id="outlook-title">The details that help you plan.</h2>
          </div>
          <p className={styles.sectionDescription}>
            One place to understand conditions now, follow the hours ahead, and look further into the week.
          </p>
        </div>

        <div className={styles.outlookGrid}>
          <article className={styles.outlookCard}>
            <span className={styles.cardIndex}>01 / NOW</span>
            <span className={styles.cardGlyph} aria-hidden="true">◉</span>
            <h3>Current conditions</h3>
            <p>Temperature, feels-like conditions, humidity, and when the weather was valid.</p>
            <span className={styles.cardFoot}>THE MOMENT, IN CONTEXT</span>
          </article>
          <article className={styles.outlookCard}>
            <span className={styles.cardIndex}>02 / HOURLY</span>
            <span className={styles.cardGlyph} aria-hidden="true">↗</span>
            <h3>Through the day</h3>
            <p>Follow hourly temperature and precipitation chances to plan what comes next.</p>
            <span className={styles.cardFoot}>THE NEXT 24 HOURS</span>
          </article>
          <article className={styles.outlookCard}>
            <span className={styles.cardIndex}>03 / DAILY</span>
            <span className={styles.cardGlyph} aria-hidden="true">▤</span>
            <h3>The week ahead</h3>
            <p>Compare daily highs, lows, conditions, and precipitation chances at a glance.</p>
            <span className={styles.cardFoot}>A SEVEN-DAY VIEW</span>
          </article>
        </div>
      </section>

      <section className={styles.principles} aria-label="Cloudmine forecast principles">
        <div>
          <span className={styles.principleMark}>01</span>
          <span><strong>Place-aware</strong><small>Philippine locations, down to barangay level in the directory.</small></span>
        </div>
        <div>
          <span className={styles.principleMark}>02</span>
          <span><strong>Time-aware</strong><small>Local clock, weather-valid time, and response age are kept distinct.</small></span>
        </div>
        <div>
          <span className={styles.principleMark}>03</span>
          <span><strong>Honest by design</strong><small>Unavailable or unverified weather is never filled in by guessing.</small></span>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>Cloudmine · Philippines-first · Non-commercial · Ad-free</span>
        <span>Weather data by Open-Meteo · Administrative directory by PSA PSGC</span>
      </footer>
    </main>
  );
}
