import { useState } from 'react';
import { format, addDays, subDays, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, User } from 'lucide-react';
import { useGetCalendar } from '@workspace/api-client-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const STATUS_COLORS: Record<string, string> = {
  confirmed: 'bg-primary/10 border-l-2 border-primary text-primary',
  checked_in: 'bg-blue-50 border-l-2 border-blue-500 text-blue-700',
  completed: 'bg-green-50 border-l-2 border-green-500 text-green-700',
  cancelled_by_customer: 'bg-red-50 border-l-2 border-red-400 text-red-600',
  cancelled_by_business: 'bg-red-50 border-l-2 border-red-400 text-red-600',
  no_show: 'bg-gray-100 border-l-2 border-gray-400 text-gray-600',
};

export function CalendarPage() {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [view, setView] = useState<'day' | 'week'>('day');

  const { data, isLoading } = useGetCalendar({ date, view });

  const bookings = data?.bookings ?? [];

  const hours = Array.from({ length: 13 }, (_, i) => i + 8); // 8am–8pm

  function getBookingTop(startsAt: string | Date) {
    const d = new Date(startsAt);
    return ((d.getHours() - 8) * 60 + d.getMinutes()) * (64 / 60);
  }

  function getBookingHeight(startsAt: string | Date, endsAt: string | Date) {
    const diff = (new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000;
    return diff * (64 / 60);
  }

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Calendar</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {view === 'day'
                ? format(new Date(date + 'T12:00:00'), 'EEEE, MMMM d, yyyy')
                : `Week of ${format(new Date(date + 'T12:00:00'), 'MMMM d')}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-md border overflow-hidden">
              <button
                className={cn('px-3 py-1.5 text-sm font-medium transition-colors', view === 'day' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground hover:bg-muted')}
                onClick={() => setView('day')}
              >Day</button>
              <button
                className={cn('px-3 py-1.5 text-sm font-medium transition-colors', view === 'week' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground hover:bg-muted')}
                onClick={() => setView('week')}
              >Week</button>
            </div>
            <Button variant="outline" size="icon" onClick={() => setDate(format(subDays(new Date(date + 'T12:00:00'), view === 'week' ? 7 : 1), 'yyyy-MM-dd'))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setDate(format(new Date(), 'yyyy-MM-dd'))}>Today</Button>
            <Button variant="outline" size="icon" onClick={() => setDate(format(addDays(new Date(date + 'T12:00:00'), view === 'week' ? 7 : 1), 'yyyy-MM-dd'))}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Calendar grid */}
        <div className="bg-card border rounded-lg overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-20"><LoadingSpinner /></div>
          ) : (
            <div className="flex overflow-x-auto">
              {/* Time column */}
              <div className="w-16 flex-shrink-0 border-r">
                <div className="h-10 border-b" />
                {hours.map(h => (
                  <div key={h} className="h-16 border-b px-2 flex items-start pt-1">
                    <span className="text-xs text-muted-foreground">{h}:00</span>
                  </div>
                ))}
              </div>

              {/* Day column(s) */}
              <div className="flex-1 relative">
                <div className="h-10 border-b px-3 flex items-center">
                  <span className="text-sm font-medium text-foreground">
                    {format(new Date(date + 'T12:00:00'), 'EEE d')}
                  </span>
                </div>
                <div className="relative" style={{ height: `${hours.length * 64}px` }}>
                  {/* Hour lines */}
                  {hours.map(h => (
                    <div key={h} className="absolute w-full border-b border-border/50" style={{ top: (h - 8) * 64 }} />
                  ))}

                  {/* Bookings */}
                  {bookings.map(b => (
                    <div
                      key={b.id}
                      className={cn('absolute left-1 right-1 rounded px-2 py-1 overflow-hidden cursor-pointer hover:opacity-80 transition-opacity', STATUS_COLORS[b.status] || 'bg-muted')}
                      style={{
                        top: getBookingTop(b.startsAt),
                        height: Math.max(getBookingHeight(b.startsAt, b.endsAt), 24),
                      }}
                    >
                      <p className="text-xs font-semibold truncate">{b.customerDisplayName}</p>
                      <p className="text-xs truncate opacity-80">{b.serviceNameSnapshot}</p>
                      {b.staffNameSnapshot && (
                        <p className="text-xs truncate opacity-60">{b.staffNameSnapshot}</p>
                      )}
                    </div>
                  ))}

                  {bookings.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <p className="text-muted-foreground text-sm">No bookings for this day</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
