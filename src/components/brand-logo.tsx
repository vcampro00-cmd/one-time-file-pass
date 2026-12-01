import logo from "@/assets/vcampro-installer-logo-green.png.asset.json";

export function BrandLogo({ className = "" }: { className?: string }) {
  return <img src={logo.url} alt="VCAMPRO INSTALLER" width={1536} height={1024} className={`brand-logo object-contain ${className}`} />;
}
