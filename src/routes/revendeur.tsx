import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Copy, KeyRound, RefreshCw, LogIn, LogOut, ShieldCheck, ShoppingCart, Smartphone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand-logo";
import { PaymentThanks } from "@/components/payment-thanks";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { claimResellerCertificate, claimResellerCredits, changeResellerPassword, changeResellerClientName, createResellerCertificateCheckout, reissueResellerLink, getResellerPanel, resellerLogin, resellerLogout } from "@/lib/resellers.functions";
import { canReissueLink, isLinkUsable } from "@/lib/resellers";
import { RESELLER_CERTIFICATE_MODELS, RESELLER_CERTIFICATES, certificateClientName, formatEuros, isResellerCertificateModel, type ResellerCertificateModel } from "@/lib/reseller-certificates";
import { resellerLinkWarrantyEnd, resellerWarrantyEnd } from "@/lib/warranty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { deviceIdentificationLabel } from "@/lib/device-identification";

export const Route = createFileRoute("/revendeur")({
  staticData: { sitemap: false },
  ssr: false,
  head: () => ({
    meta: [
      { title: "Espace revendeur — VCAMPRO INSTALLER" },
      { name: "description", content: "Espace privé des revendeurs VCAMPRO INSTALLER." },
      { property: "og:title", content: "Espace revendeur — VCAMPRO INSTALLER" },
      { property: "og:description", content: "Espace privé des revendeurs VCAMPRO INSTALLER." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ResellerPanel,
});

// Changing text gets its own remounted span: browser auto-translation rewrites text nodes,
// and React crashes when it later updates text it no longer owns.
function T({ text }: { text: string }) {
  return <span key={text}>{text}</span>;
}

const SESSION_KEY = "vcampro-reseller-session";

function ResellerPanel() {
  const [session, setSession] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const as = new URLSearchParams(window.location.search).get("as");
    if (as && /^[0-9a-f]{32}$/.test(as)) { window.history.replaceState(null, "", "/revendeur"); localStorage.setItem(SESSION_KEY, as); setSession(as); return; }
    setSession(localStorage.getItem(SESSION_KEY));
  }, []);
  if (session === undefined) return <main className="p-10 text-center text-muted-foreground">Chargement…</main>;
  if (!session) return <Login onLogin={(s) => { localStorage.setItem(SESSION_KEY, s); setSession(s); }} />;
  return <Panel session={session} onLogout={() => { localStorage.removeItem(SESSION_KEY); setSession(null); }} />;
}

function Login({ onLogin }: { onLogin: (s: string) => void }) {
  const login = useServerFn(resellerLogin);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await login({ data: { username, password } });
    setBusy(false);
    if (!res.ok) { toast.error(res.error); return; }
    onLogin(res.session);
  }
  return (
    <main className="reseller-workspace mx-auto max-w-sm space-y-6 px-5 py-10">
      <BrandLogo />
      <form onSubmit={submit} className="space-y-4 border-t border-border py-6">
        <h1 className="text-xl font-bold">Espace revendeur</h1>
        <Input autoComplete="username" autoCapitalize="none" placeholder="Identifiant" value={username} onChange={(e) => setUsername(e.target.value)} />
        <Input type="password" autoComplete="current-password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" variant="brand" className="w-full" disabled={busy || !username || !password}><LogIn /> {busy ? "Connexion…" : "Se connecter"}</Button>
      </form>
    </main>
  );
}

function Panel({ session, onLogout }: { session: string; onLogout: () => void }) {
  const key = session;
  const logout = useServerFn(resellerLogout);
  const qc = useQueryClient();
  const load = useServerFn(getResellerPanel);
  const panel = useQuery({ queryKey: ["reseller", key], queryFn: () => load({ data: { session: key } }), refetchInterval: 15000 });
  const [current, setCurrent] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const urlOf = (code: string) => `${window.location.origin}/c/${code}`;
  // Shown without https:// so it is shorter to type; Safari adds it.
  const typedUrlOf = (code: string) => `${window.location.host}/c/${code}`;

  useEffect(() => {
    if (!current) { setQr(null); return; }
    QRCode.toDataURL(urlOf(current), { width: 320, margin: 2 }).then(setQr);
  }, [current]);

  const reissue = useServerFn(reissueResellerLink);
  const reissueLink = useMutation({
    mutationFn: reissue,
    onSuccess: async (result) => {
      if (!result.ok) { toast.error(result.error); return; }
      setCurrent(result.short_code);
      await qc.invalidateQueries({ queryKey: ["reseller", key] });
      toast.success("Nouveau QR prêt — l'ancien n'est plus valable");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: () => toast.error("Nouveau QR indisponible. Réessayez."),
  });

  const claim = useServerFn(claimResellerCertificate);
  const legacyClaim = useServerFn(claimResellerCredits);
  const [pendingPurchase, setPendingPurchase] = useState<string | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);
  async function recoverPurchase(id: string) {
    setClaimBusy(true);
    try {
      const r = await claim({ data: { session: key, checkoutId: id, environment: getStripeEnvironment() } });
      if (!r.ok) { toast.error(r.error); return; }
      setCurrent(r.short_code);
      setPendingPurchase(null);
      const url = new URL(window.location.href);
      url.searchParams.delete("certificate_session");
      window.history.replaceState(null, "", url.pathname + url.search);
      toast.success("Paiement confirmé — lien de certification disponible");
      qc.invalidateQueries({ queryKey: ["reseller", key] });
    } catch { toast.error("Confirmation indisponible. Réessayez sans payer à nouveau."); }
    finally { setClaimBusy(false); }
  }
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("certificate_session");
    if (id) { setPendingPurchase(id); void recoverPurchase(id); }
    const legacy = params.get("credits_session");
    if (legacy) legacyClaim({ data: { session: key, checkoutId: legacy, environment: getStripeEnvironment() } }).then(r => {
      if (!r.ok) { toast.error(r.error); return; }
      const url = new URL(window.location.href);
      url.searchParams.delete("credits_session");
      window.history.replaceState(null, "", url.pathname + url.search);
      toast.success("Ancien achat enregistré. Contactez le responsable pour le règlement du solde.");
    }).catch(() => toast.error("Confirmation indisponible. Rechargez pour réessayer."));
  }, []);

  if (panel.isLoading) return <main className="p-10 text-center text-muted-foreground">Chargement…</main>;
  const p = panel.data;
  if (!p) return <main className="space-y-4 p-10 text-center"><p>Session expirée ou compte désactivé.</p><Button variant="brand" onClick={onLogout}><LogIn /> Se reconnecter</Button></main>;

  return (
    <main className="reseller-workspace mx-auto max-w-3xl space-y-8 px-5 py-8">
      <BrandLogo className="mx-auto w-64 max-w-full" />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Espace revendeur</p>
          <h1 className="text-2xl font-bold">{p.name}</h1>
        </div>
        <Button size="sm" variant="ghost" onClick={async () => { await logout({ data: { session } }).catch(() => {}); onLogout(); }}><LogOut /> Déconnexion</Button>
      </header>

      <Tabs defaultValue="certification" className="space-y-6">
        <TabsList className="grid h-auto w-full grid-cols-3">
          <TabsTrigger value="certification" className="h-auto gap-1.5 whitespace-normal py-2"><Smartphone className="size-4 shrink-0" /> Certification</TabsTrigger>
          <TabsTrigger value="appareils" className="h-auto gap-1.5 whitespace-normal py-2"><ShieldCheck className="size-4 shrink-0" /> Appareils certifiés</TabsTrigger>
          <TabsTrigger value="compte" className="h-auto gap-1.5 whitespace-normal py-2"><UserRound className="size-4 shrink-0" /> Mon compte</TabsTrigger>
        </TabsList>

        <TabsContent value="certification" className="space-y-8">
      <BuyCertificate session={key} prices={p.prices} />
      {pendingPurchase && <section className="access-step space-y-3 p-4">
        <p className="text-sm">{claimBusy ? "Confirmation du paiement…" : "Votre confirmation reste disponible. Réessayez sans payer à nouveau."}</p>
        <Button variant="outline" disabled={claimBusy} onClick={() => recoverPurchase(pendingPurchase)}>Vérifier mon paiement</Button>
      </section>}

      <section className="access-step space-y-4 py-6">
        <h2 className="flex items-center gap-2 font-semibold"><Smartphone className="size-5" /> Lien de certification</h2>
        <p className="text-sm text-muted-foreground">Après paiement confirmé, le lien et le QR sont disponibles pour un seul iPhone du modèle choisi, pendant 24 h. Garantie 5 mois à partir de la certification.</p>
        <p className="text-sm text-muted-foreground">QR expiré ou perdu avant l'installation ? Utilisez « Nouveau QR » dans l'historique, sans nouveau paiement. Une fois le profil installé, le certificat est validé et aucun nouveau QR n'est possible.</p>
        {current && (
          <div className="space-y-3 pt-2 text-center">
            <PaymentThanks />
            {qr && <img src={qr} alt="QR code de certification" className="mx-auto rounded-md bg-foreground p-2" width={240} height={240} />}
            <p className="text-sm text-muted-foreground">Scannez avec l'appareil photo de l'iPhone ou envoyez le lien.</p>
            <p className="select-all break-all rounded-md border border-border bg-muted/40 px-3 py-2 font-mono text-lg font-semibold">{typedUrlOf(current)}</p>
            <Button variant="outline" onClick={() => { navigator.clipboard.writeText(urlOf(current)); toast.success("Lien copié"); }}><Copy /> Copier le lien</Button>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Historique des liens</h2>
        {p.links.length === 0 && <p className="text-sm text-muted-foreground">Aucun lien pour l'instant.</p>}
        <ul className="divide-y divide-border">
          {p.links.map((l) => {
            const end = resellerLinkWarrantyEnd(l);
            const expired = end !== null && end.getTime() <= Date.now();
            return (
            <li key={l.token} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <span className="font-mono text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString("fr-FR")}</span>
              <ClientNameEditor session={key} shortCode={l.short_code} label={l.label} />
              {isResellerCertificateModel(l.model) && <span className="font-semibold">{RESELLER_CERTIFICATES[l.model].label}</span>}
              <Badge variant={l.used_at ? "default" : "outline"} className="ml-auto">{l.used_at ? "Certifié" : isLinkUsable(l) ? "En attente" : l.replaced_by ? "Remplacé" : "Expiré"}</Badge>
              {isLinkUsable(l) && <Button size="sm" variant="ghost" onClick={() => setCurrent(l.short_code)}>QR</Button>}
              {canReissueLink(l) && <Button size="sm" variant="outline" disabled={reissueLink.isPending} onClick={() => reissueLink.mutate({ data: { session: key, shortCode: l.short_code } })}><RefreshCw /> Nouveau QR</Button>}
              {end && (
                <div className={`w-full font-mono text-xs ${expired ? "text-destructive" : "text-muted-foreground"}`}>
                  <span>Certifié le {new Date(l.used_at ?? "").toLocaleDateString("fr-FR")}</span>
                  <span className="mx-2">·</span>
                  <span>Garantie jusqu'au {end.toLocaleDateString("fr-FR")}</span>
                  {expired && <span className="ml-2 font-bold">EXPIRÉE</span>}
                </div>
              )}
            </li>
            );
          })}
        </ul>
      </section>
        </TabsContent>

        <TabsContent value="appareils" className="space-y-3">
          <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5" /> Appareils certifiés <span className="font-mono text-sm text-muted-foreground">({p.devices.length})</span></h2>
          {p.devices.length === 0 && <p className="text-sm text-muted-foreground">Aucun appareil certifié pour l'instant.</p>}
          <ul className="divide-y divide-border">
            {p.devices.map((d) => {
              const end = resellerWarrantyEnd(d.certified_at);
              const expired = end !== null && end.getTime() <= Date.now();
              return (
                <li key={d.id} className="space-y-1 py-3 text-sm">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <p className="min-w-0 font-mono font-semibold break-words">{deviceIdentificationLabel(d.product, d.ios_version)}</p>
                    <Badge variant={d.cancelled ? "outline" : "default"} className="shrink-0">{d.cancelled ? "Annulé" : "Certifié"}</Badge>
                  </div>
                  {d.short_code ? <ClientNameEditor session={key} shortCode={d.short_code} label={d.label} /> : d.label && <p>{d.label}</p>}
                  <p className={`font-mono text-xs ${expired ? "text-destructive" : "text-muted-foreground"}`}>
                    {end ? <>
                      <span>Certifié le {new Date(d.certified_at ?? "").toLocaleDateString("fr-FR")}</span>
                      <span className="mx-2">·</span>
                      <span>Garantie jusqu'au {end.toLocaleDateString("fr-FR")}</span>
                      {expired && <span className="ml-2 font-bold">EXPIRÉE</span>}
                    </> : <span>Enregistré le {new Date(d.registered_at).toLocaleDateString("fr-FR")}</span>}
                  </p>
                </li>
              );
            })}
          </ul>
        </TabsContent>

        <TabsContent value="compte" className="space-y-6">
          <section className="space-y-1 rounded-lg border border-border p-5">
            <h2 className="flex items-center gap-2 font-semibold"><UserRound className="size-5" /> Mon compte</h2>
            <p className="text-sm text-muted-foreground">Revendeur</p>
            <p className="font-semibold">{p.name}</p>
          </section>
          <ChangePassword session={key} />
        </TabsContent>
      </Tabs>
    </main>
  );
}

function ClientNameEditor({ session, shortCode, label }: { session: string; shortCode: string; label: string | null }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(label ?? "");
  const qc = useQueryClient();
  const save = useServerFn(changeResellerClientName);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (result) => {
      if (!result.ok) { toast.error(result.error); return; }
      await qc.invalidateQueries({ queryKey: ["reseller", session] });
      setEditing(false);
      toast.success("Nom du client modifié");
    },
    onError: () => toast.error("Modification impossible. Réessayez."),
  });
  if (!editing) return <div className="flex min-w-0 flex-wrap items-center gap-2">
    <span className="break-words">{label || "—"}</span>
    <Button size="sm" variant="ghost" onClick={() => { setName(label ?? ""); setEditing(true); }}>Modifier le nom</Button>
  </div>;
  return <form className="w-full space-y-2 rounded-md border border-border p-3" onSubmit={(e) => {
    e.preventDefault();
    const clientName = certificateClientName(name);
    if (clientName && !mutation.isPending) mutation.mutate({ data: { session, shortCode, label: clientName } });
  }}>
    <Input autoFocus aria-label="Nom du client à modifier" value={name} onChange={e => setName(e.target.value)} maxLength={80} required disabled={mutation.isPending} />
    {!certificateClientName(name) && <p className="text-xs text-muted-foreground">Indiquez le nom du client pour continuer.</p>}
    <div className="flex flex-wrap gap-2">
      <Button type="submit" size="sm" variant="brand" disabled={mutation.isPending || !certificateClientName(name)}>{mutation.isPending ? "Enregistrement…" : "Enregistrer"}</Button>
      <Button type="button" size="sm" variant="outline" disabled={mutation.isPending} onClick={() => setEditing(false)}>Annuler</Button>
    </div>
  </form>;
}

function BuyCertificate({ session, prices }: { session: string; prices: Record<ResellerCertificateModel, number> }) {
  const [model, setModel] = useState<ResellerCertificateModel>("7");
  const [label, setLabel] = useState("");
  const [purchase, setPurchase] = useState<{ model: ResellerCertificateModel; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const start = useServerFn(createResellerCertificateCheckout);
  const spec = RESELLER_CERTIFICATES[model];
  const clientName = certificateClientName(label);
  const fetchClientSecret = async () => {
    if (!purchase) throw new Error("Choisissez un modèle");
    const r = await start({ data: { session, model: purchase.model, label: purchase.label, environment: getStripeEnvironment(), returnUrl: `${window.location.origin}/revendeur?certificate_session={CHECKOUT_SESSION_ID}` } });
    if ("error" in r) { setError(r.error); throw new Error(r.error); }
    return r.clientSecret;
  };
  return (
    <section className="space-y-4 rounded-lg border border-border p-5">
      <h2 className="flex items-center gap-2 font-semibold"><ShoppingCart className="size-5" /> Certifier un appareil</h2>
      <p className="text-sm text-muted-foreground">Choisissez le modèle et payez son certificat. Le lien et le QR sont créés uniquement après confirmation du paiement. Aucun crédit à acheter.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Modèle de l’iPhone">
        {RESELLER_CERTIFICATE_MODELS.map(m => <Button key={m} type="button" variant={model === m ? "brand" : "outline"} aria-pressed={model === m} className="h-auto flex-col py-3" onClick={() => setModel(m)}>
          <span>{RESELLER_CERTIFICATES[m].label}</span><span className="font-mono">{formatEuros(prices[m])} €</span>
        </Button>)}
      </div>
      <div className="space-y-1">
        <Input value={label} onChange={e => setLabel(e.target.value)} placeholder="Nom du client (obligatoire)" aria-label="Nom du client" required aria-invalid={!clientName} maxLength={80} />
        {!clientName && <p className="text-xs text-muted-foreground">Indiquez le nom du client pour continuer.</p>}
      </div>
      <Button variant="brand" className="h-auto w-full whitespace-normal py-3" disabled={!clientName} onClick={() => { if (!clientName) return; setError(null); setPurchase({ model, label: clientName }); }}><ShoppingCart /><T text={`Payer le certificat — ${spec.label} · ${formatEuros(prices[model])} €`} /></Button>
      {import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"]?.startsWith("pk_test_") && <p className="text-xs text-muted-foreground">Mode test — aucun paiement réel dans l’aperçu.</p>}
      <Dialog open={purchase !== null} onOpenChange={open => { if (!open) setPurchase(null); }}>
        <DialogContent className="max-h-[90vh] w-[calc(100vw-1rem)] max-w-lg overflow-x-hidden overflow-y-auto p-3 sm:p-6">
          <DialogHeader><DialogTitle>{purchase && `Certificat ${RESELLER_CERTIFICATES[purchase.model].label} — ${formatEuros(prices[purchase.model])} €`}</DialogTitle></DialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {purchase && <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}><EmbeddedCheckout /></EmbeddedCheckoutProvider>}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ChangePassword({ session }: { session: string }) {
  const change = useServerFn(changeResellerPassword);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await change({ data: { session, current, next } });
    setBusy(false);
    if (!r.ok) { toast.error(r.error); return; }
    toast.success("Mot de passe modifié");
    setCurrent(""); setNext("");
  }
  return (
    <form onSubmit={submit} className="space-y-2 rounded-lg border border-border p-5">
      <h2 className="flex items-center gap-2 font-semibold"><KeyRound className="size-5" /> Changer mon mot de passe</h2>
      <Input type="password" autoComplete="current-password" placeholder="Mot de passe actuel" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <Input type="password" autoComplete="new-password" placeholder="Nouveau mot de passe" value={next} onChange={(e) => setNext(e.target.value)} />
      <Button type="submit" variant="brand" disabled={busy || !current || !next}>Enregistrer</Button>
    </form>
  );
}
