import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { LogOut, Menu, LayoutDashboard, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { displayNameOf, useAuth, useIsInstructor } from "@/lib/auth";
import { Logo } from "./Logo";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/learn", label: "Learn Quantum" },
  { to: "/builder", label: "Circuit Builder" },
  { to: "/simulator", label: "Circuit Simulator" },
  { to: "/algorithms", label: "Algorithms" },
  { to: "/challenges", label: "Challenges" },
  { to: "/tutor", label: "AI Tutor" },
  { to: "/dashboard", label: "Dashboard" },
] as const;

const linkClass =
  "rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-secondary/70 data-[status=active]:text-cyan";

function AccountControls({ onNavigate }: { onNavigate?: () => void }) {
  const { user, ready, signOut } = useAuth();
  const instructor = useIsInstructor();
  if (!ready) return <span className="h-9 w-24" />;
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/auth" onClick={onNavigate}>
            Login
          </Link>
        </Button>
        <Button asChild variant="neon" size="sm">
          <Link to="/auth" onClick={onNavigate}>
            Get Started
          </Link>
        </Button>
      </div>
    );
  }
  const name = displayNameOf(user);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="glass" size="sm" aria-label="Account menu" className="gap-2 rounded-full pl-1.5">
          <span className="flex size-6 items-center justify-center rounded-full bg-gradient-primary text-xs font-bold">
            {name.charAt(0).toUpperCase()}
          </span>
          <span className="max-w-28 truncate">{name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="truncate">{user.email ?? name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/dashboard" onClick={onNavigate}>
            <LayoutDashboard /> Dashboard
          </Link>
        </DropdownMenuItem>
        {instructor.data && (
          <DropdownMenuItem asChild>
            <Link to="/instructor" onClick={onNavigate}>
              <GraduationCap /> Instructor
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" aria-label="QubitVerse home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center xl:flex">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={linkClass} activeOptions={{ exact: l.to === "/" }}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <AccountControls />
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="glass" size="icon" className="xl:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 border-border bg-midnight">
              <SheetTitle className="px-1">
                <Logo />
              </SheetTitle>
              <nav aria-label="Mobile" className="mt-6 flex flex-col gap-1">
                {LINKS.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={() => setOpen(false)}
                    className={`${linkClass} text-sm`}
                    activeOptions={{ exact: l.to === "/" }}
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-6 sm:hidden">
                <AccountControls onNavigate={() => setOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
