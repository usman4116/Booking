import { format } from 'date-fns';
import { Calendar, Users, TrendingUp, Clock } from 'lucide-react';
import { useGetDashboardSummary } from '@workspace/api-client-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  confirmed:            { label: 'Confirmed',   className: 'bg-primary/10 text-primary' },
  checked_in:          { label: 'Checked In',   className: 'bg-blue-100 text-blue-700' },
  completed:           { label: 'Completed',    className: 'bg-green-100 text-green-700' },
  cancelled_by_customer: { label: 'Cancelled', className: 'bg-red-100 text-red-600' },
  cancelled_by_business: { label: 'Cancelled', className: 'bg-red-100 text-red-600' },
  no_show:             { label: 'No Show',      className: 'bg-gray-100 text-gray-600' },
};

export function DashboardHome() {
  const { data, isLoading } = useGetDashboardSummary();

  if (isLoading) {
    return <DashboardLayout><LoadingSpinner text="Loading dashboard…" /></DashboardLayout>;
  }

  const stats = [
    { label: "Today's Bookings",  value: data?.todayBookings ?? 0,   icon: Calendar, color: 'text-primary' },
    { label: 'Upcoming',          value: data?.upcomingBookings ?? 0, icon: Clock,    color: 'text-blue-600' },
    { label: 'This Month',        value: data?.monthBookings ?? 0,    icon: TrendingUp, color: 'text-green-600' },
    { label: 'Total Customers',   value: data?.totalCustomers ?? 0,   icon: Users,   color: 'text-purple-600' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(stat => (
            <Card key={stat.label}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{stat.label}</p>
                    <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                  </div>
                  <div className={`p-2 rounded-lg bg-muted/50 ${stat.color}`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent bookings */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Bookings</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {!data?.recentBookings?.length ? (
              <EmptyState
                icon={<Calendar className="w-8 h-8" />}
                title="No bookings yet"
                description="Bookings will appear here once customers start booking"
                className="py-12"
              />
            ) : (
              <div className="divide-y">
                {data.recentBookings.map(b => {
                  const statusInfo = STATUS_BADGE[b.status] ?? { label: b.status, className: 'bg-muted text-muted-foreground' };
                  return (
                    <div key={b.id} className="flex items-center justify-between px-6 py-3.5 hover:bg-muted/20 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm flex-shrink-0">
                          {b.customerDisplayName?.[0]?.toUpperCase() ?? '?'}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{b.customerDisplayName}</p>
                          <p className="text-xs text-muted-foreground">{b.serviceNameSnapshot}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">{format(new Date(b.startsAt), 'dd MMM, h:mm a')}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium mt-0.5 inline-block ${statusInfo.className}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
