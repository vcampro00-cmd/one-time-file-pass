import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Copy, KeyRound, LogIn, LogOut, Plus, ShoppingCart, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand-logo";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { claimResellerCredits, changeResellerPassword, createResellerCreditCheckout, MAX_CREDITS_PER_PURCHASE, createResellerLink, getResellerPanel, resellerLogin, resellerLogout } from "@/lib/resellers.functions";
import { creditsWithBonus, isLinkUsable, RESELLER_CREDIT_PRICE_EUR } from "@/lib/resellers";
import { resellerWarrantyEnd } from "@/lib/warranty";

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
  const create = useServerFn(createResellerLink);
  const panel = useQuery({ queryKey: ["reseller", key], queryFn: () => load({ data: { session: key } }), refetchInterval: 15000 });
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const urlOf = (code: string) => `${window.location.origin}/c/${code}`;

  useEffect(() => {
    if (!current) { setQr(null); return; }
    QRCode.toDataURL(urlOf(current), { width: 320, margin: 2 }).then(setQr);
  }, [current]);

  async function newDevice() {
    setBusy(true);
    const res = await create({ data: { session: key, label } });
    setBusy(false);
    if (!res.ok) { toast.error(res.error); return; }
    setCurrent(res.short_code);
    setLabel("");
    qc.invalidateQueries({ queryKey: ["reseller", key] });
  }

  const claim = useServerFn(claimResellerCredits);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("credits_session");
    if (!id) return;
    window.history.replaceState(null, "", "/revendeur");
    claim({ data: { session: key, checkoutId: id, environment: getStripeEnvironment() } }).then((r) => {
      if (!r.ok) toast.error(r.error);
      else if (r.added > 0) toast.success(`${r.added} crédit${r.added > 1 ? "s" : ""} ajouté${r.added > 1 ? "s" : ""}`);
      qc.invalidateQueries({ queryKey: ["reseller", key] });
    });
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
        <div className="rounded-md border border-primary/40 px-4 py-2 text-center">
          <p className="font-mono text-3xl font-bold text-primary"><T text={String(p.credits)} /></p>
          <p className="text-xs text-muted-foreground"><T text={p.credits > 1 ? "crédits" : "crédit"} /></p>
        </div>
      </header>

      <BuyCredits session={key} />
      <ChangePassword session={key} />

      <section className="access-step space-y-4 py-6">
        <h2 className="flex items-center gap-2 font-semibold"><Smartphone className="size-5" /> Nouvel appareil</h2>
        <p className="text-sm text-muted-foreground">Chaque appareil utilise 1 crédit. Le lien est valable 24 h pour un seul iPhone, garantie 5 mois.</p>
        <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nom du client (facultatif)" maxLength={80} />
        <Button variant="brand" className="w-full" disabled={busy || p.credits < 1} onClick={newDevice}>
          <Plus /> <T text={p.credits < 1 ? "Crédits insuffisants" : busy ? "Création…" : "Certifier un appareil (1 crédit)"} />
        </Button>
        {current && (
          <div className="space-y-3 pt-2 text-center">
            {qr && <img src={qr} alt="QR code de certification" className="mx-auto rounded-md bg-foreground p-2" width={240} height={240} />}
            <p className="text-sm text-muted-foreground">Scannez avec l'appareil photo de l'iPhone ou envoyez le lien.</p>
            <p className="select-all break-all rounded-md border border-border bg-muted/40 px-3 py-2 font-mono text-sm">{urlOf(current)}</p>
            <Button variant="outline" onClick={() => { navigator.clipboard.writeText(urlOf(current)); toast.success("Lien copié"); }}><Copy /> Copier le lien</Button>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Historique</h2>
        {p.links.length === 0 && <p className="text-sm text-muted-foreground">Aucun appareil pour l'instant.</p>}
        <ul className="divide-y divide-border">
          {p.links.map((l) => {
            const end = resellerWarrantyEnd(l.used_at);
            const expired = end !== null && end.getTime() <= Date.now();
            return (
            <li key={l.token} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <span className="font-mono text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString("fr-FR")}</span>
              <span>{l.label || "—"}</span>
              <Badge variant={l.used_at ? "default" : "outline"} className="ml-auto">{l.used_at ? "Certifié" : isLinkUsable(l) ? "En attente" : "Expiré"}</Badge>
              {isLinkUsable(l) && <Button size="sm" variant="ghost" onClick={() => setCurrent(l.short_code)}>QR</Button>}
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
    </main>
  );
}

function BuyCredits({ session }: { session: string }) {
  const [qty, setQty] = useState(3);
  const [qtyText, setQtyText] = useState("3");
  const [open, setOpen] = useState(false);
  const start = useServerFn(createResellerCreditCheckout);
  const fetchClientSecret = async () => {
    const r = await start({ data: { session, quantity: qty, environment: getStripeEnvironment(), returnUrl: `${window.location.origin}/revendeur?credits_session={CHECKOUT_SESSION_ID}` } });
    if ("error" in r) throw new Error(r.error);
    return r.clientSecret;
  };
  return (
    <section className="space-y-3 rounded-lg border border-border p-5">
      <h2 className="flex items-center gap-2 font-semibold"><ShoppingCart className="size-5" /> Acheter des crédits</h2>
      <p className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">PROMO : 4 crédits pour le prix de 3 !</p>
      <p className="text-sm text-muted-foreground">{`${RESELLER_CREDIT_PRICE_EUR} € par crédit.`} Pour 3 crédits payés, 1 offert. Ajoutés dès le paiement confirmé.</p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" aria-label="Moins" onClick={() => { const n = Math.max(1, qty - 1); setQty(n); setQtyText(String(n)); }}>−</Button>
        <Input inputMode="numeric" pattern="[0-9]*" aria-label="Nombre de crédits" className="w-16 text-center" value={qtyText}
          onChange={(e) => {
            const t = e.target.value.replace(/\D/g, "").slice(0, 2);
            setQtyText(t);
            const n = Number(t);
            if (n >= 1) setQty(Math.min(MAX_CREDITS_PER_PURCHASE, n));
          }}
          onBlur={() => setQtyText(String(qty))} />
        <Button type="button" variant="outline" aria-label="Plus" onClick={() => { const n = Math.min(MAX_CREDITS_PER_PURCHASE, qty + 1); setQty(n); setQtyText(String(n)); }}>+</Button>
        <Button variant="brand" className="flex-1" onClick={() => setOpen(true)}><ShoppingCart /> <T text={`Payer ${qty} — recevoir ${creditsWithBonus(qty)} crédit${creditsWithBonus(qty) > 1 ? "s" : ""} · ${qty * RESELLER_CREDIT_PRICE_EUR} €`} /></Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100vw-1rem)] max-w-lg overflow-x-hidden overflow-y-auto p-3 sm:p-6">
          <DialogHeader><DialogTitle><T text={`${creditsWithBonus(qty)} crédit${creditsWithBonus(qty) > 1 ? "s" : ""} — ${qty * RESELLER_CREDIT_PRICE_EUR} €`} /></DialogTitle></DialogHeader>
          {open && (
            <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ChangePassword({ session }: { session: string }) {
  const change = useServerFn(changeResellerPassword);
  const [open, setOpen] = useState(false);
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
    setCurrent(""); setNext(""); setOpen(false);
  }
  if (!open) return <Button variant="outline" size="sm" onClick={() => setOpen(true)}><KeyRound /> Changer mon mot de passe</Button>;
  return (
    <form onSubmit={submit} className="space-y-2 rounded-lg border border-border p-5">
      <h2 className="flex items-center gap-2 font-semibold"><KeyRound className="size-5" /> Changer mon mot de passe</h2>
      <Input type="password" autoComplete="current-password" placeholder="Mot de passe actuel" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <Input type="password" autoComplete="new-password" placeholder="Nouveau mot de passe" value={next} onChange={(e) => setNext(e.target.value)} />
      <div className="flex gap-2">
        <Button type="submit" variant="brand" disabled={busy || !current || !next}>Enregistrer</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Annuler</Button>
      </div>
    </form>
  );
}
