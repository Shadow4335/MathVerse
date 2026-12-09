import { Home, BookOpen, Sigma, PencilLine, FlaskConical, Lightbulb, Timer, LayoutDashboard, Library, ShieldCheck, Settings, type LucideIcon } from "lucide-react";
export const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Home", icon: Home }, { href: "/chapters", label: "Chapters", icon: BookOpen },
  { href: "/formulas", label: "Formulas", icon: Sigma }, { href: "/practice", label: "Practice", icon: PencilLine },
  { href: "/lab", label: "Lab", icon: FlaskConical }, { href: "/tutor", label: "Tutor", icon: Lightbulb },
  { href: "/exams", label: "Exams", icon: Timer }, { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/resources", label: "Resources", icon: Library }, { href: "/quality", label: "Quality", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings },
];
