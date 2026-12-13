import { describe, expect, it } from "vitest";

import { CARD_IMAGES, getEventImage } from "./eventImages";

describe("getEventImage", () => {
  it("selects the fallback using the event ID", () => {
    const eventId = 289;

    expect(getEventImage(eventId)).toBe(CARD_IMAGES[eventId % CARD_IMAGES.length]);
  });

  it("uses a configured event banner on both the listing and detail page", () => {
    const banner = "https://example.test/event-banner.jpg";

    expect(getEventImage(289, banner)).toBe(banner);
  });
});
