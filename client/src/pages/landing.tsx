import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ShoppingCart, 
  LayoutDashboard, 
  Users, 
  BarChart3, 
  CreditCard, 
  Clock,
  ChefHat,
  TableProperties
} from "lucide-react";

const features = [
  {
    icon: ShoppingCart,
    title: "Point of Sale",
    description: "Fast, intuitive order taking with product search and category filters",
  },
  {
    icon: TableProperties,
    title: "Table Management",
    description: "Visual floor plan with real-time table status and order tracking",
  },
  {
    icon: ChefHat,
    title: "Kitchen Display",
    description: "Real-time order updates with station-based workflow for kitchen staff",
  },
  {
    icon: CreditCard,
    title: "Payment Processing",
    description: "Accept cash and M-Pesa payments with split payment support",
  },
  {
    icon: BarChart3,
    title: "Sales Reports",
    description: "Comprehensive analytics with daily, weekly, and monthly breakdowns",
  },
  {
    icon: Users,
    title: "Staff Management",
    description: "Role-based access control with shift tracking and performance metrics",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent" />
      
      <header className="relative border-b border-border/40">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <ShoppingCart className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">Lounge POS</span>
          </div>
          <a href="/api/login">
            <Button size="lg" data-testid="button-login">
              Sign In
            </Button>
          </a>
        </div>
      </header>

      <main className="relative">
        <section className="container mx-auto px-4 py-20 text-center">
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1.5 text-sm text-muted-foreground">
              <Clock className="mr-2 h-4 w-4" />
              Production-ready POS system for hospitality
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
              Modern Point of Sale for{" "}
              <span className="text-primary">Your Lounge</span>
            </h1>
            <p className="text-lg text-muted-foreground md:text-xl">
              A complete restaurant management system designed for lounges and bars in Kenya.
              Handle orders, payments, inventory, and staff with ease.
            </p>
            <div className="flex flex-col gap-4 pt-4 sm:flex-row sm:justify-center">
              <a href="/api/login">
                <Button size="lg" className="w-full sm:w-auto touch-target" data-testid="button-get-started">
                  <LayoutDashboard className="mr-2 h-5 w-5" />
                  Get Started
                </Button>
              </a>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mb-12 text-center">
              <h2 className="text-3xl font-bold text-foreground">
                Everything You Need to Run Your Business
              </h2>
              <p className="mt-4 text-muted-foreground">
                Built specifically for lounges and restaurants in Kenya
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <Card key={feature.title} className="hover-elevate">
                  <CardHeader>
                    <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                      <feature.icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-20">
          <Card className="mx-auto max-w-4xl bg-primary text-primary-foreground">
            <CardContent className="flex flex-col items-center gap-6 p-8 text-center sm:p-12">
              <h2 className="text-2xl font-bold sm:text-3xl">
                Ready to Transform Your Operations?
              </h2>
              <p className="max-w-xl text-primary-foreground/80">
                Get started today and see how our POS system can help streamline your lounge operations.
              </p>
              <a href="/api/login">
                <Button
                  size="lg"
                  variant="outline"
                  className="touch-target bg-transparent text-primary-foreground border-primary-foreground/40"
                  data-testid="button-start-now"
                >
                  Start Now
                </Button>
              </a>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Lounge POS System - Kericho, Kenya</p>
        </div>
      </footer>
    </div>
  );
}
