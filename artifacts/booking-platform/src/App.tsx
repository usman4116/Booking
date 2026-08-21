import { Route, Switch, Router as WouterRouter, Redirect } from 'wouter';
import { useAuth } from '@workspace/replit-auth-web';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LoadingSpinner } from '@/components/ui/spinner';
import NotFound from '@/pages/not-found';

// Public pages
import { BookingPage } from '@/pages/public/BookingPage';
import { ManagePage } from '@/pages/public/ManagePage';

// Dashboard pages
import { DashboardHome } from '@/pages/dashboard/DashboardHome';
import { BookingsPage } from '@/pages/dashboard/BookingsPage';
import { ServicesPage } from '@/pages/dashboard/ServicesPage';
import { StaffPage } from '@/pages/dashboard/StaffPage';
import { SettingsPage } from '@/pages/dashboard/SettingsPage';
import { CalendarPage } from '@/pages/dashboard/CalendarPage';
import { AvailabilityPage } from '@/pages/dashboard/AvailabilityPage';
import { CustomersPage } from '@/pages/dashboard/CustomersPage';
import { OnboardingPage } from '@/pages/onboarding/OnboardingPage';

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading, login } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    );
  }
  if (!isAuthenticated) {
    login();
    return null;
  }
  return <Component />;
}

function LandingRedirect() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-background"><LoadingSpinner /></div>;
  if (isAuthenticated) return <Redirect to="/dashboard" />;
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center max-w-md px-4">
        <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mx-auto mb-6">
          <span className="text-white font-bold text-xl">B</span>
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-2">BookEase</h1>
        <p className="text-muted-foreground mb-8">Professional booking management for modern salons.</p>
        <a
          href="/api/login?returnTo=/"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-8"
        >
          Sign in to continue
        </a>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingRedirect} />

      {/* Public booking flow */}
      <Route path="/book/:slug" component={BookingPage} />
      <Route path="/manage/:token" component={ManagePage} />

      {/* Onboarding */}
      <Route path="/onboarding">
        <ProtectedRoute component={OnboardingPage} />
      </Route>

      {/* Dashboard */}
      <Route path="/dashboard">
        <ProtectedRoute component={DashboardHome} />
      </Route>
      <Route path="/dashboard/calendar">
        <ProtectedRoute component={CalendarPage} />
      </Route>
      <Route path="/dashboard/bookings">
        <ProtectedRoute component={BookingsPage} />
      </Route>
      <Route path="/dashboard/services">
        <ProtectedRoute component={ServicesPage} />
      </Route>
      <Route path="/dashboard/staff">
        <ProtectedRoute component={StaffPage} />
      </Route>
      <Route path="/dashboard/availability">
        <ProtectedRoute component={AvailabilityPage} />
      </Route>
      <Route path="/dashboard/customers">
        <ProtectedRoute component={CustomersPage} />
      </Route>
      <Route path="/dashboard/settings">
        <ProtectedRoute component={SettingsPage} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Router />
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );
}
