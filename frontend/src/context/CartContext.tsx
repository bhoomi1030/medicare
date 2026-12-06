import React, { createContext, useContext, useState } from 'react';
import { Medicine } from '../types';

export interface CartItem {
  medicine: Medicine;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  prescriptionId: number | null;
  totalItems: number;
  totalPrice: number;
  addToCart: (medicine: Medicine, quantity?: number) => void;
  setPrescriptionItemsToCart: (
    prescriptionId: number,
    entries: Array<{ medicine: Medicine; quantity: number }>
  ) => void;
  updateQuantity: (medicineId: number, quantity: number) => void;
  removeItem: (medicineId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [prescriptionId, setPrescriptionId] = useState<number | null>(null);

  const addToCart = (medicine: Medicine, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.medicine.id === medicine.id);
      if (existing) {
        return prev.map((i) =>
          i.medicine.id === medicine.id
            ? { ...i, medicine, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { medicine, quantity }];
    });
  };

  const setPrescriptionItemsToCart = (
    rxId: number,
    entries: Array<{ medicine: Medicine; quantity: number }>
  ) => {
    setPrescriptionId(rxId);
    setItems((prev) => {
      const next = [...prev];
      for (const entry of entries) {
        if (entry.medicine.stock <= 0 || entry.medicine.isExpired || !entry.medicine.isActive) {
          continue;
        }
        const safeQty = Math.min(entry.quantity, entry.medicine.stock);
        const idx = next.findIndex((i) => i.medicine.id === entry.medicine.id);
        if (idx >= 0) {
          next[idx] = { medicine: entry.medicine, quantity: safeQty };
        } else {
          next.push({ medicine: entry.medicine, quantity: safeQty });
        }
      }
      return next;
    });
  };

  const updateQuantity = (medicineId: number, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.medicine.id !== medicineId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.medicine.id === medicineId ? { ...i, quantity } : i))
    );
  };

  const removeItem = (medicineId: number) => {
    setItems((prev) => prev.filter((i) => i.medicine.id !== medicineId));
  };

  const clearCart = () => {
    setItems([]);
    setPrescriptionId(null);
  };

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = items.reduce(
    (acc, item) => acc + item.medicine.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        prescriptionId,
        totalItems,
        totalPrice,
        addToCart,
        setPrescriptionItemsToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
