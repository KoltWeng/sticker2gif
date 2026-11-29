import { useEffect, useRef } from "react";

interface AdSlotProps {
  isPro: boolean;
  slotId?: string;
  label?: string;
  onUpgradeClick?: () => void;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({ isPro, slotId }: AdSlotProps) {
  const adClient = (import.meta.env.VITE_ADSENSE_CLIENT as string | undefined)?.trim();
  const resolvedSlot = (slotId || (import.meta.env.VITE_ADSENSE_SLOT as string | undefined))?.trim();
  const pushedRef = useRef(false);

  useEffect(() => {
    if (isPro || !adClient || !resolvedSlot || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore AdSense script errors in blocked environments
    }
  }, [isPro, adClient, resolvedSlot]);

  // Hide completely for Pro users or before Google AdSense is configured
  if (isPro || !adClient || !resolvedSlot) {
    return null;
  }

  return (
    <div className="ad-slot" aria-label="Advertisement">
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={adClient}
        data-ad-slot={resolvedSlot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
