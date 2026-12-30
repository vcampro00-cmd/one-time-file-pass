import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getDeviceCertificate } from "@/lib/certificate-status.functions";
import type { CertificateState } from "@/lib/certificate-status";

const states: Record<CertificateState, { label: string; detail: string; tone: string }> = {
  active: { label: "ACTIF", detail: "Apple confirme que ce certificat est valide.", tone: "border-primary text-primary" },
  revoked: { label: "RÉVOQUÉ", detail: "Apple a révoqué ce certificat : l'application doit être signée à nouveau.", tone: "border-destructive text-destructive" },
  expired: { label: "EXPIRÉ", detail: "La date de validité est dépassée : l'application doit être signée à nouveau.", tone: "border-destructive text-destructive" },
  not_covered: { label: "AUTRE APPAREIL", detail: "L'IPA publié n'a pas été signé pour l'UDID de cet appareil.", tone: "border-destructive text-destructive" },
  unknown: { label: "NON CONFIRMÉ", detail: "Apple n'a pas confirmé le statut. Réessayez dans un instant.", tone: "border-border text-muted-foreground" },
};

export function DeviceCertificate({ deviceId, device, signed }: { deviceId: string; device: string; signed: boolean }) {
  const [open, setOpen] = useState(false);
  const read = useServerFn(getDeviceCertificate);
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["device-certificate", deviceId],
    queryFn: () => read({ data: { deviceId } }),
    enabled: open,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  if (!signed) return null;
  const state = data && states[data.state];
  const day = (iso: string) => new Date(iso).toLocaleDateString("fr-FR");
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}><ShieldCheck /> Voir le certificat</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Certificat</DialogTitle>
            <DialogDescription translate="no">{device}</DialogDescription>
          </DialogHeader>
          <div aria-live="polite" className="min-w-0 space-y-4">
            {isFetching && <p className="py-8 text-center text-sm text-muted-foreground">Vérification auprès d'Apple…</p>}
            {!isFetching && error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
            {!isFetching && !error && data && state && <>
              <div className={`border-l-2 pl-4 ${state.tone}`}>
                <p className="font-mono text-2xl font-bold">{state.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">{state.detail}</p>
              </div>
              <dl className="divide-y divide-border border-y border-border text-sm">
                {[
                  ["Titulaire", data.team],
                  ["Certificat", data.holder],
                  ["Émis le", day(data.issuedAt)],
                  ["Valable jusqu'au", day(data.expiresAt)],
                  ["UDID inclus", data.deviceIncluded ? "Oui" : "Non"],
                  ["N° de série", data.serial],
                  ["Vérifié le", new Date(data.checkedAt).toLocaleString("fr-FR")],
                ].map(([label, value]) => <div key={label} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 py-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-words" translate="no">{value}</dd>
                </div>)}
              </dl>
            </>}
            <Button size="sm" variant="outline" disabled={isFetching} onClick={() => refetch()}><RefreshCw /> Vérifier à nouveau</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
