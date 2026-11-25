import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProofVideo } from "@/components/proof-video";

describe("ProofVideo", () => {
  it("does not attach or load a video source until the renter taps the thumbnail", () => {
    const { container } = render(<ProofVideo id="listing-1" path="proof.webm" title="Ngara bedsitter" />);

    expect(container.querySelector("video")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play proof video for Ngara bedsitter" }));

    const video = container.querySelector("video");
    expect(video).toHaveAttribute("src", "/api/public/proof/listing-1?retry=0");
    expect(video?.autoplay).toBe(true);
  });
});
