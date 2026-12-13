import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ from: vi.fn(), update: vi.fn(), eq: vi.fn(), select: vi.fn(), maybeSingle: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { updateResellerClientName } from "./reseller-client-name.server";

describe("reseller client name edits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const chain = { update: mocks.update, eq: mocks.eq, select: mocks.select, maybeSingle: mocks.maybeSingle };
    mocks.from.mockReturnValue(chain);
    mocks.update.mockReturnValue(chain);
    mocks.eq.mockReturnValue(chain);
    mocks.select.mockReturnValue(chain);
    mocks.maybeSingle.mockResolvedValue({ data: { short_code: "AB2K" }, error: null });
  });
  it("refuses blank names without writing", async () => {
    expect((await updateResellerClientName("own", "AB2K", "  ")).ok).toBe(false);
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("updates only the name and scopes the write to the authenticated reseller", async () => {
    expect((await updateResellerClientName("own", "AB2K", "  Paul   Martin ")).ok).toBe(true);
    expect(mocks.update).toHaveBeenCalledWith({ label: "Paul Martin" });
    expect(mocks.eq.mock.calls).toEqual([["short_code", "AB2K"], ["reseller_id", "own"]]);
  });
  it("does not report success for another reseller's or missing link", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect((await updateResellerClientName("own", "AB2K", "Paul Martin")).ok).toBe(false);
  });
  it("reports failed saves", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: { message: "failed" } });
    expect((await updateResellerClientName("own", "AB2K", "Paul Martin")).ok).toBe(false);
  });
});