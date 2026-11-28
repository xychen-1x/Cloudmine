"use client";

import { useEffect, useState } from "react";

type Props = {
  timezone: string;
};

export function LocalTimeClock({ timezone }: Props) {
  const [time, setTime] = useState("—");

  useEffect(() => {
    const update = () => {
      try {
        setTime(new Intl.DateTimeFormat("en-PH", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
          timeZone: timezone,
        }).format(new Date()));
      } catch {
        setTime("Unavailable");
      }
    };

    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [timezone]);

  return (
    <p className="local-time-line">
      <span>Local time</span>
      <strong>{time}</strong>
    </p>
  );
}
