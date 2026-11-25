import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OfficeFloorPlan } from "./shared";

vi.mock("./store", () => ({
  useCampus: () => ({ t: (vietnamese: string) => vietnamese }),
}));

describe("Geometric office plan", () => {
  it("renders an accessible geometric plan without image textures or filters", () => {
    const { container } = render(<OfficeFloorPlan />);
    expect(screen.getByRole("img", { name: /Sơ đồ văn phòng 2D/ })).toBeInTheDocument();
    expect(container.querySelectorAll("rect").length).toBeGreaterThan(0);
    expect(container.querySelector("image, filter, linearGradient, radialGradient")).toBeNull();
  });

  it("keeps accessible title IDs unique when several plans are rendered", () => {
    render(<><OfficeFloorPlan /><OfficeFloorPlan /></>);
    const images = screen.getAllByRole("img", { name: /Sơ đồ văn phòng 2D/ });
    expect(images).toHaveLength(2);
    expect(images[0]!.getAttribute("aria-labelledby")).not.toBe(images[1]!.getAttribute("aria-labelledby"));
  });
});
