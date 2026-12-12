import { NavLink } from "react-router-dom";
import { Rocket } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/onboarding", label: "Get started" },
  { to: "/priorities", label: "Priorities" },
  { to: "/reports", label: "Reports" },
];

const NavBar = () => (
  <header className="border-b border-slate-200">
    <div className="container mx-auto flex h-14 max-w-4xl items-center gap-6 px-4">
      <span className="flex items-center gap-2 font-semibold text-primary">
        <Rocket className="h-5 w-5" /> Crewboard
      </span>
      <nav className="flex gap-4 text-sm">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => cn("transition-colors hover:text-primary", isActive ? "font-medium text-slate-900" : "text-muted-foreground")}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  </header>
);

export default NavBar;
