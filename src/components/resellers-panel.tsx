import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Euro, ExternalLink, KeyRound, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { openResellerPanelAsOwner } from "@/lib/resellers.functions";
import { hashPassword, isValidUsername, MIN_PASSWORD_LENGTH, normalizeUsername, randomHex, sha256Hex } from "@/lib/resellers";
import { deviceStatus } from "@/lib/device-status";
import { RESELLER_WARRANTY_MONTHS, warrantyEnd } from "@/lib/warranty";
import { RESELLER_CERTIFICATE_MODELS, RESELLER_CERTIFICATES, formatEuros, isResellerCertificateModel, resellerPriceCents, type ResellerCertificateModel } from "@/lib/reseller-certificates";

type Reseller = { id: string; name: string; username: string | null; credits: number; active: boolean; created_at: string };

export function ResellersPanel() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["resellers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("resellers").select("id, name, username, credits, active, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Reseller[];
    },
  });
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["resellers"] });
  const loginUrl = typeof window !== "undefined" ? `${window.location.origin}/revendeur` : "/revendeur";

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const u = normalizeUsername(username);
    if (!name.trim()) { toast.error("Indiquez le nom"); return; }
    if (!isValidUsername(u)) { toast.error("Identifiant : 3 à 32 lettres, chiffres, . _ -"); return; }
    if (password.length < MIN_PASSWORD_LENGTH) { toast.error(`Mot de passe : ${MIN_PASSWORD_LENGTH} caractères minimum`); return; }
    const { error } = await supabase.from("resellers").insert({
      name: name.trim(), username: u, password_hash: await hashPassword(password),
      credits: 0, access_key_hash: await sha256Hex(randomHex()),
    });
    if (error) { toast.error(error.code === "23505" ? "Identifiant déjà utilisé" : "Échec de la création"); return; }
    navigator.clipboard?.writeText(`${loginUrl}\nIdentifiant : ${u}\nMot de passe : ${password}`).catch(() => {});
    toast.success("Revendeur créé — accès copiés");
    setName(""); setUsername(""); setPassword("");
    refresh();
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-2xl font-bold">Revendeurs</h2>
        <span className="font-mono text-xs text-muted-foreground">Page de connexion : {loginUrl}</span>
      </div>
      <form onSubmit={add} className="grid gap-2 rounded-lg border border-border p-4 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <Input placeholder="Nom du revendeur" value={name} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Identifiant" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} />
        <Input placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" variant="brand"><UserPlus /> Créer</Button>
      </form>
      <ul className="divide-y divide-border border-y border-border">
        {(list.data ?? []).map((r) => <ResellerRow key={r.id} r={r} onChange={refresh} />)}
        {list.data?.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">Aucun revendeur.</li>}
      </ul>
    </section>
  );
}

function ResellerRow({ r, onChange }: { r: Reseller; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [pricing, setPricing] = useState(false);
  const devices = useQuery({
    queryKey: ["reseller-devices", r.id],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.from("devices").select("id, token, product, serial, ready_at, cancelled_at, ipa_path, created_at").eq("reseller_id", r.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function update(values: Partial<{ credits: number; active: boolean; password_hash: string }>) {
    const { error } = await supabase.from("resellers").update(values).eq("id", r.id);
    if (error) toast.error("Échec"); else onChange();
  }

  async function newPassword() {
    const p = window.prompt(`Nouveau mot de passe pour ${r.name} :`);
    if (!p) return;
    if (p.length < MIN_PASSWORD_LENGTH) { toast.error(`${MIN_PASSWORD_LENGTH} caractères minimum`); return; }
    await update({ password_hash: await hashPassword(p) });
    toast.success("Mot de passe modifié");
  }

  const openAs = useServerFn(openResellerPanelAsOwner);
  async function viewPanel() {
    const w = window.open("", "_blank");
    const res = await openAs({ data: { resellerId: r.id } });
    if (!res.ok) { w?.close(); toast.error(res.error); return; }
    if (w) w.location.href = `/revendeur?as=${res.session}`; else window.location.href = `/revendeur?as=${res.session}`;
  }

  async function remove() {
    if (!window.confirm(`Supprimer définitivement le revendeur ${r.name} ? Ses appareils restent dans la liste.`)) return;
    const { error } = await supabase.from("resellers").delete().eq("id", r.id);
    if (error) toast.error("Échec de la suppression"); else { toast.success("Revendeur supprimé"); onChange(); }
  }

  return (
    <li className="space-y-3 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="mr-auto flex items-center gap-2 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          <span className={`font-semibold ${r.active ? "" : "text-muted-foreground line-through"}`}>{r.name}</span>
          <span className="font-mono text-xs text-muted-foreground">{r.username ?? "sans identifiant"}</span>
        </button>
        {r.credits > 0 && <span className="text-xs text-muted-foreground">Ancien solde : {r.credits} — à régler directement</span>}
        <Button size="sm" variant="outline" onClick={viewPanel}><ExternalLink /> Voir son panneau</Button>
        <Button size="sm" variant={pricing ? "brand" : "outline"} aria-expanded={pricing} onClick={() => setPricing(!pricing)}><Euro /> Tarifs</Button>
        <Button size="sm" variant="ghost" onClick={newPassword}><KeyRound /> Mot de passe</Button>
        <Button size="sm" variant="ghost" onClick={() => update({ active: !r.active })}>{r.active ? "Désactiver" : "Activer"}</Button>
        <Button size="sm" variant="ghost" className="text-destructive" onClick={remove}><Trash2 /> Supprimer</Button>
      </div>
      {pricing && <ResellerPrices resellerId={r.id} name={r.name} />}
      {open && (
        <div className="ml-6 rounded-md border border-border p-3">
          <p className="mb-2 text-sm font-semibold">Appareils certifiés par {r.name}</p>
          {devices.isPending && <p className="text-sm text-muted-foreground">Chargement…</p>}
          {devices.data?.length === 0 && <p className="text-sm text-muted-foreground">Aucun appareil pour l'instant.</p>}
          <ul className="space-y-1">
            {devices.data?.map((d) => {
              const st = deviceStatus(d);
              const end = d.ready_at ? warrantyEnd(new Date(d.ready_at), RESELLER_WARRANTY_MONTHS) : null;
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="text-muted-foreground">{new Date(d.created_at).toLocaleString("fr-FR")}</span>
                  <span>{d.product}{d.serial ? ` · Série ${d.serial}` : ""}</span>
                  {end && <span className={end.getTime() < Date.now() ? "text-destructive" : "text-muted-foreground"}>Garantie jusqu'au {end.toLocaleDateString("fr-FR")}</span>}
                  <Badge variant={st === "installed" ? "default" : "outline"} className="ml-auto">{st === "installed" ? "Installé" : st === "certified" ? "Certifié" : st === "pending" ? "En attente" : "Annulé"}</Badge>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </li>
  );
}

// Owner only: the certificate price this reseller pays for each model. An empty field keeps the default price.
function ResellerPrices({ resellerId, name }: { resellerId: string; name: string }) {
  const qc = useQueryClient();
  const key = ["reseller-prices", resellerId];
  const saved = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("reseller_prices").select("model, amount").eq("reseller_id", resellerId);
      if (error) throw error;
      return data;
    },
  });
  const [draft, setDraft] = useState<Partial<Record<ResellerCertificateModel, string>>>({});
  const [busy, setBusy] = useState(false);
  if (saved.isPending) return <p className="ml-6 text-sm text-muted-foreground">Chargement…</p>;
  if (saved.isError) return <p role="alert" className="ml-6 text-sm text-destructive">Impossible de charger les tarifs.</p>;
  const current = (m: ResellerCertificateModel) => {
    const row = saved.data.find(p => p.model === m);
    return row ? formatEuros(row.amount) : "";
  };
  const value = (m: ResellerCertificateModel) => draft[m] ?? current(m);
  const invalid = RESELLER_CERTIFICATE_MODELS.filter(m => value(m).trim() !== "" && resellerPriceCents(value(m)) === null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (invalid.length > 0) { toast.error("Prix invalide : entre 1 et 1000 €"); return; }
    setBusy(true);
    const rows = RESELLER_CERTIFICATE_MODELS.flatMap(m => { const amount = resellerPriceCents(value(m)); return amount === null ? [] : [{ reseller_id: resellerId, model: m, amount, updated_at: new Date().toISOString() }]; });
    const cleared = RESELLER_CERTIFICATE_MODELS.filter(m => value(m).trim() === "" && saved.data?.some(p => p.model === m));
    const up = rows.length > 0 ? await supabase.from("reseller_prices").upsert(rows) : { error: null };
    const del = cleared.length > 0 ? await supabase.from("reseller_prices").delete().eq("reseller_id", resellerId).in("model", cleared) : { error: null };
    setBusy(false);
    if (up.error || del.error) { toast.error("Échec de l'enregistrement"); return; }
    setDraft({});
    await qc.invalidateQueries({ queryKey: key });
    toast.success(`Tarifs de ${name} enregistrés`);
  }

  return (
    <form onSubmit={save} className="ml-6 space-y-3 rounded-md border border-border p-3">
      <p className="text-sm font-semibold">Tarifs de {name}</p>
      <p className="text-xs text-muted-foreground">Prix du certificat payé par ce revendeur, par modèle. Champ vide = prix standard.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RESELLER_CERTIFICATE_MODELS.filter(isResellerCertificateModel).map(m => (
          <label key={m} className="space-y-1 text-xs">
            <span className="font-semibold">{RESELLER_CERTIFICATES[m].label} (€)</span>
            <Input inputMode="decimal" aria-label={`Prix ${RESELLER_CERTIFICATES[m].label} pour ${name}`} aria-invalid={invalid.includes(m)} placeholder={`${RESELLER_CERTIFICATES[m].euros} (standard)`} value={value(m)} onChange={e => setDraft({ ...draft, [m]: e.target.value })} disabled={busy} />
          </label>
        ))}
      </div>
      {invalid.length > 0 && <p role="alert" className="text-xs text-destructive">Prix invalide : entre 1 et 1000 €.</p>}
      <Button type="submit" size="sm" variant="brand" disabled={busy || invalid.length > 0}>{busy ? "Enregistrement…" : "Enregistrer les tarifs"}</Button>
    </form>
  );
}
