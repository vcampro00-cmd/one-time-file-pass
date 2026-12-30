import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { DevicesPanel } from "./devices-panel";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function openDevice() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(["devices"], [{
    id: "test-device", token: "test-token", udid: "test-udid-123",
    product: "iPhone 11", ios_version: "18.5", serial: null,
    ready_at: "2026-12-07T12:00:00Z", installed_at: "2026-12-07T12:00:00Z",
    cancelled_at: null, app_name: "VCAMPRO", created_at: "2026-12-07T12:00:00Z",
    reseller: false, reseller_id: null, customer_phone: null, resellers: null,
  }]);
  render(<QueryClientProvider client={client}><DevicesPanel /></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: /^Gérer$/ }));
}

describe("UDID copy button", () => {
  it("opens the official certificate check synchronously without putting the UDID in the URL", async () => {
    let finishCopy = () => {};
    const writeText = vi.fn(() => new Promise<void>((resolve) => { finishCopy = resolve; }));
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    openDevice();
    fireEvent.click(screen.getByRole("button", { name: "Vérifier le certificat KravaSign" }));
    expect(writeText).toHaveBeenCalledWith("test-udid-123");
    expect(open).toHaveBeenCalledWith("https://www.kravasign.com/check-order", "_blank", "noopener,noreferrer");
    expect(toast.success).not.toHaveBeenCalled();
    finishCopy();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("reports a failed clipboard copy when checking a certificate", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    vi.spyOn(window, "open").mockReturnValue(null);
    openDevice();
    fireEvent.click(screen.getByRole("button", { name: "Vérifier le certificat KravaSign" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("copies the selected UDID and opens KravaSign before copying resolves", async () => {
    let finishCopy = () => {};
    const writeText = vi.fn(() => new Promise<void>((resolve) => { finishCopy = resolve; }));
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    openDevice();
    fireEvent.click(screen.getByRole("button", { name: /^Copier$/ }));
    expect(writeText).toHaveBeenCalledWith("test-udid-123");
    expect(open).toHaveBeenCalledWith("https://www.kravasign.com/purchase", "_blank", "noopener,noreferrer");
    expect(toast.success).not.toHaveBeenCalled();
    finishCopy();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("reports clipboard rejection instead of claiming the UDID was copied", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    vi.spyOn(window, "open").mockReturnValue(null);
    openDevice();
    fireEvent.click(screen.getByRole("button", { name: /^Copier$/ }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
  });
});