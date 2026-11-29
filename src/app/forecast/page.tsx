import styles from "./forecast.module.css";

export default function ForecastPage() {
  return (
    <main className={styles.page}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>YOUR WEATHER</p>
        <h2>Find the forecast for a place.</h2>
        <p className={styles.description}>
          Choose a Philippine location from the search field in the top bar. Cloudmine will open its available weather view with local time, response freshness, hourly detail, and the week ahead.
        </p>
      </header>

      <section className={styles.selectionPanel} aria-labelledby="selection-title">
        <div className={styles.selectionMark} aria-hidden="true">⌖</div>
        <div className={styles.selectionCopy}>
          <p className={styles.panelKicker}>START WITH A LOCATION</p>
          <h3 id="selection-title">Where would you like to check?</h3>
          <p>
            Search by region, province, city, municipality, or barangay. Select a result to open its location page. Forecasts appear only where the location and coordinates have been verified.
          </p>
        </div>
        <div className={styles.searchHint}>
          <span className={styles.searchDot} />
          <span>Use the location search above</span>
        </div>
      </section>

      <section className={styles.capabilities} aria-label="Forecast information">
        <article>
          <span>01</span>
          <h3>Current conditions</h3>
          <p>See available temperature, feels-like conditions, humidity, and weather-valid time.</p>
        </article>
        <article>
          <span>02</span>
          <h3>Hourly outlook</h3>
          <p>Follow temperature and precipitation chance through the next 24 hours.</p>
        </article>
        <article>
          <span>03</span>
          <h3>Seven-day outlook</h3>
          <p>Compare the daily condition, precipitation chance, highs, and lows.</p>
        </article>
      </section>

      <p className={styles.note}>
        Some Philippine administrative areas are listed before they are forecast-enabled. Cloudmine will not substitute a nearby location or parent-area estimate and label it as exact-area weather.
      </p>
    </main>
  );
}
