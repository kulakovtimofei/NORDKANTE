"use client";

import { useTranslations } from "next-intl";
import { useMoney } from "@/components/providers/store-provider";
import { cn } from "@/lib/utils";

export function Price({
  price,
  compareAt,
  from,
  size = "md",
  className,
}: {
  price: number;
  compareAt?: number | null;
  from?: boolean;
  size?: "md" | "lg";
  className?: string;
}) {
  const t = useTranslations("product");
  const { format } = useMoney();
  const onSale = !!compareAt && compareAt > price;
  const main = format(price);
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 font-mono", size === "lg" ? "text-2xl" : "text-sm", className)}>
      {onSale ? (
        <>
          <span className="text-sale">
            <span className="sr-only">{t("salePrice", { price: main })}</span>
            <span aria-hidden="true">{main}</span>
          </span>
          <s className={cn("text-muted-foreground", size === "lg" ? "text-base" : "text-xs")}>
            <span className="sr-only">{t("oldPrice", { price: format(compareAt!) })}</span>
            <span aria-hidden="true">{format(compareAt!)}</span>
          </s>
        </>
      ) : (
        <span>{from ? t("from", { price: main }) : main}</span>
      )}
    </p>
  );
}
