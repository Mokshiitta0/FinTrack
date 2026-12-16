import {
  BriefcaseBusiness,
  CarFront,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  ReceiptText,
  ShoppingBag,
  Sprout,
  UtensilsCrossed,
} from 'lucide-react'

export const FINTRACK_CATEGORY_ICONS = {
  Food: UtensilsCrossed,
  Travel: CarFront,
  Shopping: ShoppingBag,
  Bills: ReceiptText,
  Health: HeartPulse,
  Education: GraduationCap,
  Entertainment: Clapperboard,
  Salary: BriefcaseBusiness,
  Freelance: BriefcaseBusiness,
  Business: BriefcaseBusiness,
  Investment: BriefcaseBusiness,
  Gift: BriefcaseBusiness,
  Others: Sprout,
  Other: Sprout,
}

export function getCategoryIcon(category) {
  return FINTRACK_CATEGORY_ICONS[category] || Sprout
}
