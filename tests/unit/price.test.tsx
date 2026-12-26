// @vitest-environment jsdom
import "./setup";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Price } from "@/components/ui/price";

describe("Price", () => {
  it("annonce le prix promo et l'ancien prix", () => {
    render(<Price amount={1000} compareAt={5000} />);
    expect(screen.getByText(/Prix en promotion/)).toBeInTheDocument();
    expect(screen.getByText(/Ancien prix/).closest("s")).toHaveTextContent(
      /5\s000\sFCFA/,
    );
  });

  it("n'affiche pas d'ancien prix sans vraie remise", () => {
    render(<Price amount={1000} compareAt={1000} />);
    expect(screen.queryByText(/Ancien prix/)).not.toBeInTheDocument();
  });
});
