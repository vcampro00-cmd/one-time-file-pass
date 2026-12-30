import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PaymentThanks } from "./payment-thanks";

afterEach(cleanup);

describe("payment thank-you message", () => {
  it("thanks the customer for paying the full amount honestly", () => {
    render(<PaymentThanks />);
    expect(screen.getByText("Merci pour votre honnêteté")).toBeInTheDocument();
    expect(screen.getByText(/totalité du montant/)).toBeInTheDocument();
    expect(screen.getByText(/respect pour notre entreprise/)).toBeInTheDocument();
  });
});
