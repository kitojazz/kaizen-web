"use client";

import { useEffect, useState } from "react";

type Props = {
  name?: string;
  defaultValue?: string;
  required?: boolean;
  list?: string;
  placeholder?: string;
  className?: string;
  counts: Record<string, number>;
  orderInputId: string;
  currentCategory?: string;
  currentOrder?: number;
};

export default function FaqCategoryInput({
  name = "category",
  defaultValue = "",
  required,
  list,
  placeholder,
  className,
  counts,
  orderInputId,
  currentCategory,
  currentOrder,
}: Props) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    const key = value.trim();
    const next =
      currentCategory && key === currentCategory.trim() && currentOrder
        ? currentOrder
        : (counts[key] ?? 0) + 1;
    const orderInput = document.getElementById(orderInputId) as HTMLInputElement | null;
    if (orderInput) orderInput.value = String(next);
  }, [value, counts, orderInputId, currentCategory, currentOrder]);

  return (
    <input
      name={name}
      required={required}
      maxLength={120}
      list={list}
      placeholder={placeholder}
      className={className}
      value={value}
      onChange={(e) => setValue(e.target.value)}
    />
  );
}
