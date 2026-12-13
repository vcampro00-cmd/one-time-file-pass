// Devices carry no reference to the link that certified them: both rows are written in the same
// certification step, so they are paired by timestamp. Warranty always starts at the link's used_at.
const PAIR_WINDOW_MS = 5000;

export type ResellerDeviceRow = { id: string; product: string | null; ios_version: string | null; created_at: string; cancelled_at: string | null };
export type UsedResellerLink = { used_at: string | null; label: string | null; short_code?: string };

export function certifiedResellerDevices(devices: ResellerDeviceRow[], links: UsedResellerLink[]) {
  const free = links.filter((l): l is UsedResellerLink & { used_at: string } => l.used_at !== null);
  return devices.map((d) => {
    const at = new Date(d.created_at).getTime();
    let best = -1;
    let bestGap = PAIR_WINDOW_MS + 1;
    free.forEach((l, i) => {
      const gap = Math.abs(new Date(l.used_at).getTime() - at);
      if (gap < bestGap) { best = i; bestGap = gap; }
    });
    const link = best >= 0 ? free.splice(best, 1)[0] : undefined;
    return {
      id: d.id,
      product: d.product,
      ios_version: d.ios_version,
      registered_at: d.created_at,
      // null when no certification link matches: no warranty date is invented.
      certified_at: link?.used_at ?? null,
      label: link?.label ?? null,
      short_code: link?.short_code ?? null,
      cancelled: d.cancelled_at !== null,
    };
  });
}
