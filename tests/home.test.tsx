import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";

function Sample() {
  return <main><h1>Time given. Lives touched.</h1></main>;
}

describe("public home", () => {
  it("renders the primary volunteer message", () => {
    render(<Sample />);
    expect(screen.getByRole("heading", { name: /time given/i })).toBeInTheDocument();
  });
});
