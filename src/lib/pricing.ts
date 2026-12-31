import type { CartItem } from '../types/store';

export const COLOR_HEX_MAP: Record<string, string> = {
  Sand: '#C9B79C',
  Stone: '#B8B2A6',
  Bone: '#E8E3D9',
  Oatmeal: '#D6CBB8',
  Charcoal: '#3B3D3F',
  Obsidian: '#181817',
  Black: '#141413',
  Camel: '#A9845E',
  Espresso: '#46372C',
  Olive: '#5E634D',
  Slate: '#5A636B',
  Cream: '#EDE8DC',
};

export function getColorHex(colorName: string): string {
  const exact = COLOR_HEX_MAP[colorName.trim()];
  if (exact) return exact;
  const key = Object.keys(COLOR_HEX_MAP).find(
    (k) => k.toLowerCase() === colorName.trim().toLowerCase(),
  );
  return key ? COLOR_HEX_MAP[key] : '#8B857C';
}

export function formatBDT(amount: number, symbol = '৳'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${symbol}${safe.toLocaleString('en-IN')}`;
}

export function getEffectivePrice(regularPrice: number, salePrice: number | null): number {
  if (salePrice !== null && Number.isFinite(salePrice) && salePrice > 0 && salePrice < regularPrice) {
    return salePrice;
  }
  return regularPrice;
}

export function calculateDiscountPercent(regularPrice: number, salePrice: number | null): number {
  if (!Number.isFinite(regularPrice) || regularPrice <= 0) return 0;
  if (salePrice === null || !Number.isFinite(salePrice) || salePrice <= 0 || salePrice >= regularPrice) {
    return 0;
  }
  return Math.round(((regularPrice - salePrice) / regularPrice) * 100);
}

export function getStockLabel(stockQuantity: number): {
  label: string;
  tone: 'in_stock' | 'low_stock' | 'out_of_stock';
} {
  if (stockQuantity <= 0) {
    return { label: 'Out of stock', tone: 'out_of_stock' };
  }
  if (stockQuantity <= 5) {
    return { label: `Low stock (${stockQuantity} left)`, tone: 'low_stock' };
  }
  return { label: 'In stock', tone: 'in_stock' };
}

export interface PromoCalculation {
  valid: boolean;
  code: string | null;
  discount: number;
  message: string;
}

export function evaluatePromoCode(rawCode: string, subtotal: number): PromoCalculation {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, code: null, discount: 0, message: '' };
  }
  if (code === 'WELCOME10') {
    const discount = Math.min(Math.round(subtotal * 0.1), 2500);
    return {
      valid: true,
      code,
      discount,
      message: '10% off applied (up to ৳2,500).',
    };
  }
  if (code === 'DHAKA500') {
    if (subtotal < 3500) {
      return {
        valid: false,
        code: null,
        discount: 0,
        message: 'DHAKA500 requires a minimum subtotal of ৳3,500.',
      };
    }
    return {
      valid: true,
      code,
      discount: 500,
      message: '৳500 flat discount applied.',
    };
  }
  return {
    valid: false,
    code: null,
    discount: 0,
    message: 'Unrecognized promo code. Try WELCOME10 or DHAKA500.',
  };
}

export function calculateCartTotals(
  items: Pick<CartItem, 'unitPrice' | 'quantity'>[],
  city: string,
  promoCode: string,
  deliveryFeeDhaka = 80,
  deliveryFeeOutside = 150,
  freeDeliveryThreshold = 5000,
): {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  itemCount: number;
  promo: PromoCalculation;
  freeDeliveryRemaining: number;
} {
  const subtotal = items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const promo = evaluatePromoCode(promoCode, subtotal);
  const discountedSubtotal = Math.max(0, subtotal - promo.discount);
  const isDhaka = city.trim().toLowerCase() === 'dhaka';
  const baseFee = isDhaka ? deliveryFeeDhaka : deliveryFeeOutside;
  const deliveryFee =
    subtotal === 0 ? 0 : discountedSubtotal >= freeDeliveryThreshold ? 0 : baseFee;
  const freeDeliveryRemaining = Math.max(0, freeDeliveryThreshold - discountedSubtotal);
  const total = discountedSubtotal + deliveryFee;

  return {
    subtotal,
    discount: promo.discount,
    deliveryFee,
    total,
    itemCount,
    promo,
    freeDeliveryRemaining,
  };
}
