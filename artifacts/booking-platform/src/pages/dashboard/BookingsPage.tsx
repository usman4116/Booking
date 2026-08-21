import { useState } from 'react';
import { format } from 'date-fns';
import { Search, Calendar, Mail } from 'lucide-react';
import { useListBookings, useUpdateBookingStatus } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  confirmed:            { label: 'Confirmed',    className: 'bg-primary/10 text-primary' },
  checked_in:          { label: 'Checked In',    className: 'bg-blue-100 text-blue-700' },
  completed:           { label: 'Completed',     className: 'bg-green-100 text-green-700' },
  cancelled_by_customer: { label: 'Cancelled',  className: 'bg-red-100 text-red-600' },
  cancelled_by_business: { label: 'Cancelled',  className: 'bg-red-100 text-red-600' },
  no_show:             { label: 'No Show',       className: 'bg-gray-100 text-gray-600' },
  rescheduled:         { label: 'Rescheduled',   className: 'bg-yellow-100 text-yellow-700' },
};

export function BookingsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);

  const { data, isLoading } = useListBookings({ status: statusFilter === 'all' ? undefined : statusFilter });
  const updateStatus = useUpdateBookingStatus();

  const bookings = data?.items ?? [];

  const filtered = bookings.filter(b => {
    const q = search.toLowerCase();
    return (
      !q ||
      b.customerDisplayName?.toLowerCase().includes(q) ||
      b.customerEmail?.toLowerCase().includes(q) ||
      b.publicReference?.toLowerCase().includes(q)
    );
  });

  const handleStatus = (id: string, status: string) => {
    updateStatus.mutate(
      { id, data: { status } as any },
      {
        onSuccess: () => {
          toast.success(`Booking ${status.replace(/_/g, ' ')}`);
          qc.invalidateQueries({ queryKey: ['listBookings'] });
          setSelectedBooking(null);
        },
        onError: () => toast.error('Failed to update status'),
      }
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Bookings</h1>
            <p className="text-muted-foreground text-sm mt-0.5">{data?.total ?? 0} total</p>
          </div>
          <div className="flex gap-2">
            <div className="relative w-52">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36"><SelectValue placeholder="All statuses" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="checked_in">Checked In</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled_by_business">Cancelled</SelectItem>
                <SelectItem value="no_show">No Show</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-card border rounded-lg overflow-hidden">
          <div className="hidden sm:grid grid-cols-[1fr_1fr_auto_auto_auto] gap-4 px-4 py-2.5 border-b bg-muted/30 text-xs font-medium text-muted-foreground uppercase tracking-wide">
            <div>Customer</div>
            <div>Service</div>
            <div>Date &amp; Time</div>
            <div>Staff</div>
            <div>Status</div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-16"><LoadingSpinner /></div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={<Calendar className="w-8 h-8" />} title="No bookings" description="Bookings will appear here" className="py-16" />
          ) : (
            filtered.map(b => {
              const statusInfo = STATUS_BADGE[b.status] ?? { label: b.status, className: 'bg-muted text-muted-foreground' };
              return (
                <div
                  key={b.id}
                  className="grid sm:grid-cols-[1fr_1fr_auto_auto_auto] gap-3 px-4 py-3.5 border-b last:border-0 hover:bg-muted/20 cursor-pointer transition-colors items-center"
                  onClick={() => setSelectedBooking(b)}
                >
                  <div>
                    <p className="font-medium text-sm">{b.customerDisplayName}</p>
                    <p className="text-xs text-muted-foreground">{b.customerEmail}</p>
                  </div>
                  <p className="text-sm truncate">{b.serviceNameSnapshot}</p>
                  <p className="text-sm text-muted-foreground whitespace-nowrap">
                    {format(new Date(b.startsAt), 'dd MMM, h:mm a')}
                  </p>
                  <p className="text-sm text-muted-foreground">{b.staffNameSnapshot ?? '—'}</p>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium whitespace-nowrap ${statusInfo.className}`}>
                    {statusInfo.label}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Booking detail dialog */}
      <Dialog open={!!selectedBooking} onOpenChange={() => setSelectedBooking(null)}>
        <DialogContent className="sm:max-w-md">
          {selectedBooking && (
            <>
              <DialogHeader>
                <DialogTitle>Booking #{selectedBooking.publicReference}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground block text-xs mb-0.5">Customer</span>{selectedBooking.customerDisplayName}</div>
                  <div><span className="text-muted-foreground block text-xs mb-0.5">Email</span>{selectedBooking.customerEmail}</div>
                  <div><span className="text-muted-foreground block text-xs mb-0.5">Service</span>{selectedBooking.serviceNameSnapshot}</div>
                  <div><span className="text-muted-foreground block text-xs mb-0.5">Staff</span>{selectedBooking.staffNameSnapshot ?? '—'}</div>
                  <div><span className="text-muted-foreground block text-xs mb-0.5">Date</span>{format(new Date(selectedBooking.startsAt), 'dd MMMM yyyy')}</div>
                  <div><span className="text-muted-foreground block text-xs mb-0.5">Time</span>{format(new Date(selectedBooking.startsAt), 'h:mm a')} – {format(new Date(selectedBooking.endsAt), 'h:mm a')}</div>
                </div>
                {selectedBooking.customerNote && (
                  <div className="p-3 bg-muted/40 rounded-md text-sm">
                    <p className="text-xs text-muted-foreground mb-1">Customer note</p>
                    <p>{selectedBooking.customerNote}</p>
                  </div>
                )}
              </div>
              <Separator />
              {['confirmed', 'checked_in'].includes(selectedBooking.status) && (
                <div className="flex gap-2 justify-end pt-1">
                  {selectedBooking.status === 'confirmed' && (
                    <Button size="sm" variant="outline" onClick={() => handleStatus(selectedBooking.id, 'checked_in')}>
                      Check In
                    </Button>
                  )}
                  {selectedBooking.status === 'checked_in' && (
                    <Button size="sm" variant="outline" onClick={() => handleStatus(selectedBooking.id, 'completed')}>
                      Complete
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="text-destructive border-destructive/30 hover:bg-destructive/5" onClick={() => handleStatus(selectedBooking.id, 'cancelled_by_business')}>
                    Cancel
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleStatus(selectedBooking.id, 'no_show')}>
                    No Show
                  </Button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
