"use client";

import { useState, type SyntheticEvent } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";

/**
 * Shows the Town SVG inline and, when a Plot is hovered or tapped, its date
 * and Contribution Count (read from the Plot's `data-date`/`data-count`).
 * `svg` must come from `renderTownSvg`, which escapes everything it writes.
 */
export function TownView({
  svg,
  label,
  locale,
}: {
  readonly svg: string;
  readonly label: string;
  readonly locale: Locale;
}) {
  const t = getDictionary(locale);
  const [details, setDetails] = useState<string | null>(null);

  function showPlot(event: SyntheticEvent) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const plot = target.closest("[data-date]");
    const date = plot?.getAttribute("data-date");
    const count = Number(plot?.getAttribute("data-count"));
    if (date && Number.isInteger(count)) setDetails(t.town.plotDetails(date, count));
  }

  return (
    <figure className="town">
      <div
        className="town__scroll"
        role="img"
        aria-label={label}
        onPointerOver={showPlot}
        onClick={showPlot}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <figcaption className="town__details" aria-live="polite">
        {details ?? t.town.plotHint}
      </figcaption>
    </figure>
  );
}
