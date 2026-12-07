import { useState } from "react";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createCodeCheckout } from "@/lib/payments.functions";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { IPHONE_MODEL_LABELS, IPHONE_MODEL_PRICE_EUR, type IPhoneModel } from "@/lib/iphone-model";

function Checkout({ reseller, model }: { reseller: boolean; model: IPhoneModel }) {
  const fetchClientSecret = async () => {
    const r = await createCodeCheckout({
      data: {
        returnUrl: `${window.location.origin}/achat/retour?session_id={CHECKOUT_SESSION_ID}`,
        environment: getStripeEnvironment(),
        reseller,
        model,
      },
    });
    if ("error" in r) throw new Error(r.error);
    return r.clientSecret;
  };
  return (
    <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
      <EmbeddedCheckout />
    </EmbeddedCheckoutProvider>
  );
}

export function BuyCode({ reseller = false, model }: { reseller?: boolean; model?: IPhoneModel }) {
  const [open, setOpen] = useState<IPhoneModel | null>(null);
  const selectedModel = open ?? model ?? "7";
  const price = reseller ? 50 : IPHONE_MODEL_PRICE_EUR[selectedModel];
  const isTest = (import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"] as string | undefined)?.startsWith("pk_test_");
  const shownModels: IPhoneModel[] = model ? [model] : ["8", "7"];
  return (
    <div className="space-y-2 border-t border-border pt-6">
      <p className="text-center text-sm text-muted-foreground">{reseller ? "Tarif revendeur" : "Pas de code ?"}</p>
      {reseller ? (
        <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => setOpen("7")}>
          <ShoppingCart /> Acheter un code — 50 €
        </Button>
      ) : (
        shownModels.map((m) => (
          <Button key={m} type="button" variant="outline" size="lg" className="w-full" onClick={() => setOpen(m)}>
            <ShoppingCart /> {IPHONE_MODEL_LABELS[m]} — {IPHONE_MODEL_PRICE_EUR[m]} €
          </Button>
        ))
      )}
      {isTest && <p className="text-center text-xs text-muted-foreground">Mode test : aucun vrai paiement.</p>}
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle><span key={price}>Code d’accès 20 minutes{reseller ? "" : ` · ${IPHONE_MODEL_LABELS[selectedModel]}`} — {price} €</span></DialogTitle>
          </DialogHeader>
          {open && <Checkout reseller={reseller} model={open} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
