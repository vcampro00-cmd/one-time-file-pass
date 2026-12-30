import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeviceCertificate } from "./device-certificate";

const { read } = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => read }));
vi.mock("@/lib/certificate-status.functions", () => ({ getDeviceCertificate: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function show(signed = true, cancelled = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><DeviceCertificate deviceId="test-device" device="IPHONE 11" signed={signed} cancelled={cancelled} /></QueryClientProvider>);
}

describe("automatic certificate status", () => {
  it("checks and shows Apple's active result without a click", async () => {
    read.mockResolvedValue({ state: "active", checkedAt: "2026-12-30T14:00:00Z" });
    show();
    expect(await screen.findByText("ACTIF")).toBeInTheDocument();
    expect(read).toHaveBeenCalledWith({ data: { deviceId: "test-device" } });
  });
  it("shows revoked instead of active", async () => {
    read.mockResolvedValue({ state: "revoked", checkedAt: "2026-12-30T14:00:00Z" });
    show();
    expect(await screen.findByText("RÉVOQUÉ")).toBeInTheDocument();
    expect(screen.queryByText("ACTIF")).not.toBeInTheDocument();
  });
  it("shows local cancellation without asking Apple", () => {
    show(true, true);
    expect(screen.getByText("ANNULÉ")).toBeInTheDocument();
    expect(read).not.toHaveBeenCalled();
  });
  it("does not claim active when verification fails", async () => {
    read.mockRejectedValue(new Error("Unavailable"));
    show();
    expect(await screen.findByText("NON CONFIRMÉ")).toBeInTheDocument();
    expect(screen.queryByText("ACTIF")).not.toBeInTheDocument();
  });
  it("does not check devices without a signed IPA", () => {
    show(false);
    expect(screen.getByText("EN ATTENTE D'IPA")).toBeInTheDocument();
    expect(read).not.toHaveBeenCalled();
  });
});