import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";

describe("Shared playful button contract", () => {
  it("adds theme hooks without changing click behavior or refs", () => {
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref} onClick={onClick}>Review item</Button>);
    const button = screen.getByRole("button", { name: "Review item" });
    expect(button).toHaveClass("ui-button");
    expect(button).toHaveAttribute("data-variant", "default");
    expect(ref.current).toBe(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("exposes outline and icon variants without baked-in soft shadow utilities", () => {
    render(<Button variant="outline" size="icon" aria-label="Open navigation">+</Button>);
    const button = screen.getByRole("button", { name: "Open navigation" });
    expect(button).toHaveAttribute("data-variant", "outline");
    expect(button).toHaveAttribute("data-size", "icon");
    expect(button.className.split(" ").some((name) => /^shadow(?:-|$)/.test(name))).toBe(false);
  });

  it("retains disabled semantics", () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Unavailable</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Unavailable" }));
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Unavailable" })).toBeDisabled();
  });

  it("preserves link navigation through the slot API", () => {
    render(<Button asChild variant="secondary"><a href="/office">Office link</a></Button>);
    const link = screen.getByRole("link", { name: "Office link" });
    expect(link).toHaveAttribute("href", "/office");
    expect(link).toHaveClass("ui-button");
    expect(link).toHaveAttribute("data-variant", "secondary");
  });
});
