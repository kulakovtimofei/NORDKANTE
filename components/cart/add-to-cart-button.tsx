"use client";

import { useTranslations } from "next-intl";
import { Loader2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "./cart-provider";

export function AddToCartButton({
  variantId,
  quantity = 1,
  name,
  disabled,
  className,
  size = "lg",
  tabIndex,
}: {
  variantId: string;
  quantity?: number;
  name: string;
  disabled?: boolean;
  className?: string;
  size?: "default" | "lg" | "sm";
  tabIndex?: number;
}) {
  const t = useTranslations("product");
  const { add, pending } = useCart();
  return (
    <Button size={size} className={className} disabled={disabled || pending} tabIndex={tabIndex} onClick={() => add(variantId, quantity, name)}>
      {pending ? <Loader2 className="animate-spin" /> : <ShoppingBag />}
      {t("addToCart")}
    </Button>
  );
}
