import { useState } from 'react';
import { format } from 'date-fns';
import { Search, Mail, Phone, Calendar } from 'lucide-react';
import { useListCustomers, useGetCustomer } from '@workspace/api-client-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { EmptyState } from '@/components/ui/empty-state';

const STATUS_BADGE: Record<string, string> = {
  confirmed: 'bg-primary/10 text-primary',
  completed: 'bg-green-100 text-green-700',
  cancelled_by_customer: 'bg-red-100 text-red-600',
  cancelled_by_business: 'bg-red-100 text-red-600',
  no_show: 'bg-gray-100 text-gray-600',
};

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const { data, isLoading } = useListCustomers({ q: debouncedSearch || undefined });
  const { data: detail } = useGetCustomer(selectedId!, { query: { enabled: !!selectedId } });

  const customers = data?.items ?? [];

  function handleSearch(val: string) {
    setSearch(val);
    clearTimeout((handleSearch as any)._t);
    (handleSearch as any)._t = setTimeout(() => setDebouncedSearch(val), 400);
  }

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Customers</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {data?.total ?? 0} total customer{(data?.total ?? 0) !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search customers…"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-card border rounded-lg overflow-hidden">
          <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-4 px-4 py-2.5 border-b bg-muted/30 text-xs font-medium text-muted-foreground uppercase tracking-wide">
            <div>Name</div>
            <div>Email</div>
            <div>Bookings</div>
            <div>Last Visit</div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-16"><LoadingSpinner /></div>
          ) : customers.length === 0 ? (
            <EmptyState icon={<Search className="w-8 h-8" />} title="No customers found" description={debouncedSearch ? 'Try a different search' : 'Customers appear here after their first booking'} className="py-16" />
          ) : (
            customers.map(c => (
              <div
                key={c.id}
                className="grid grid-cols-[1fr_1fr_auto_auto] gap-4 px-4 py-3 border-b last:border-0 hover:bg-muted/20 cursor-pointer transition-colors items-center"
                onClick={() => setSelectedId(c.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm flex-shrink-0">
                    {c.displayName[0].toUpperCase()}
                  </div>
                  <span className="font-medium text-sm">{c.displayName}</span>
                </div>
                <span className="text-sm text-muted-foreground">{c.email}</span>
                <Badge variant="secondary" className="justify-self-center">{(c as any).bookingCount ?? 0}</Badge>
                <span className="text-sm text-muted-foreground text-right">
                  {(c as any).lastBookingAt ? format(new Date((c as any).lastBookingAt), 'dd MMM yyyy') : '—'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Customer detail sheet */}
      <Sheet open={!!selectedId} onOpenChange={() => setSelectedId(null)}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          {detail ? (
            <>
              <SheetHeader className="mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                    {detail.displayName[0].toUpperCase()}
                  </div>
                  <div>
                    <SheetTitle>{detail.displayName}</SheetTitle>
                    <p className="text-muted-foreground text-sm">Customer since {format(new Date(detail.createdAt), 'MMMM yyyy')}</p>
                  </div>
                </div>
              </SheetHeader>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span>{detail.email}</span>
                </div>
                {detail.phoneE164 && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{detail.phoneE164}</span>
                  </div>
                )}
              </div>

              <Separator className="mb-4" />

              <h3 className="font-semibold text-sm mb-3">Booking History ({detail.bookings.length})</h3>
              <div className="space-y-2">
                {detail.bookings.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No bookings yet</p>
                ) : detail.bookings.map(b => (
                  <div key={b.id} className="p-3 rounded-md border bg-card">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{b.serviceNameSnapshot}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_BADGE[b.status] || 'bg-muted text-muted-foreground'}`}>
                        {b.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(b.startsAt), 'dd MMM yyyy, h:mm a')}
                    </div>
                    {b.staffNameSnapshot && <p className="text-xs text-muted-foreground mt-0.5">{b.staffNameSnapshot}</p>}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-32"><LoadingSpinner /></div>
          )}
        </SheetContent>
      </Sheet>
    </DashboardLayout>
  );
}
