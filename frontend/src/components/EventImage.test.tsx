import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EventImage } from "./EventImage";

describe("EventImage", () => {
  it("uses the local placeholder when the remote image fails", () => {
    render(
      <EventImage
        src="https://example.test/event.jpg"
        alt="Concert stage"
      />,
    );

    const image = screen.getByAltText("Concert stage");
    fireEvent.error(image);

    expect(image).toHaveAttribute("src", "/event-placeholder.svg");
  });
});
