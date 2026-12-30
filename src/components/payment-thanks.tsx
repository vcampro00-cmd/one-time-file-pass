import { HeartHandshake } from "lucide-react";

/** Warm thank-you shown once a payment has been confirmed. */
export function PaymentThanks({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-lg border border-accent/40 bg-card/60 p-4 text-center ${className}`}>
      <HeartHandshake className="mx-auto size-6 text-accent" aria-hidden />
      <p className="mt-2 font-semibold text-accent">Merci pour votre honnêteté</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Vous avez réglé la totalité du montant prévu, sans manquement à votre engagement et avec un vrai respect pour notre
        entreprise. C&rsquo;est grâce à des clients honnêtes comme vous que nous pouvons continuer notre travail. Merci pour
        votre confiance.
      </p>
    </div>
  );
}
