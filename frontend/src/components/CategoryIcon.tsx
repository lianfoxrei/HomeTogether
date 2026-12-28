import React from 'react';
import {
  BookOpen,
  Briefcase,
  Car,
  Coins,
  Gamepad2,
  Gift,
  HeartPulse,
  Home,
  Receipt,
  ShoppingBag,
  Tags,
  Utensils,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICON_OPTIONS: Array<{ id: string; Icon: LucideIcon }> = [
  { id: 'utensils', Icon: Utensils },
  { id: 'shopping-bag', Icon: ShoppingBag },
  { id: 'zap', Icon: Zap },
  { id: 'home', Icon: Home },
  { id: 'car', Icon: Car },
  { id: 'book-open', Icon: BookOpen },
  { id: 'heart-pulse', Icon: HeartPulse },
  { id: 'gamepad-2', Icon: Gamepad2 },
  { id: 'briefcase', Icon: Briefcase },
  { id: 'gift', Icon: Gift },
  { id: 'coins', Icon: Coins },
  { id: 'receipt', Icon: Receipt },
];

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  CATEGORY_ICON_OPTIONS.map((item) => [item.id, item.Icon])
);

export const CategoryIcon: React.FC<{
  icon?: string | null;
  className?: string;
}> = ({ icon, className = 'h-4 w-4' }) => {
  const IconComp = (icon && ICON_MAP[icon]) || Tags;
  return <IconComp className={className} />;
};
