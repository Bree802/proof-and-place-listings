import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appwriteStorage } from "@/integrations/appwrite/client";
import { ProofVideo } from "@/components/proof-video";

describe("ProofVideo", () => {
  const viewUrl =
    "https://fra.cloud.appwrite.io/v1/storage/buckets/videos/files/proof.webm/view?project=6b00eefc001109ecc0ca";

  beforeEach(() => {
    vi.spyOn(appwriteStorage, "getFileView").mockReturnValue(viewUrl);
  });

  afterEach(() => vi.restoreAllMocks());

  it("does not attach or load a video source until the renter taps the thumbnail", () => {
    const { container } = render(<ProofVideo path="proof.webm" title="Ngara bedsitter" />);

    expect(container.querySelector("video")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play proof video for Ngara bedsitter" }));

    const video = container.querySelector("video");
    expect(video).toHaveAttribute("src", viewUrl);
    expect(video?.autoplay).toBe(true);
  });

  it("adds a cache-busting retry parameter after a playback error", () => {
    const { container } = render(<ProofVideo path="proof.webm" title="Ngara bedsitter" />);
    fireEvent.click(screen.getByRole("button", { name: "Play proof video for Ngara bedsitter" }));
    fireEvent.error(container.querySelector("video")!);
    fireEvent.click(screen.getByRole("button", { name: "Retry video" }));

    expect(container.querySelector("video")).toHaveAttribute(
      "src",
      `${viewUrl}&retry=1`,
    );
  });
});
