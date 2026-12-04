import {
  CreditCard,
  Home,
  Popcorn,
  ShoppingBasket,
  Car,
  HeartPulse,
  GraduationCap,
  Layers,
} from 'lucide-react';
import { CategoryId } from '../types/finance';

interface CategoryIconProps {
  category: CategoryId;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case 'cartao':
      return <CreditCard className={className} aria-hidden="true" />;
    case 'casa':
      return <Home className={className} aria-hidden="true" />;
    case 'lazer':
      return <Popcorn className={className} aria-hidden="true" />;
    case 'alimentacao':
      return <ShoppingBasket className={className} aria-hidden="true" />;
    case 'transporte':
      return <Car className={className} aria-hidden="true" />;
    case 'saude':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'educacao':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'outros':
    default:
      return <Layers className={className} aria-hidden="true" />;
  }
}
