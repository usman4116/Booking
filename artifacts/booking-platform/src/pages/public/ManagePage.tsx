import { useParams } from 'wouter';
import { format, parseISO } from 'date-fns';
import { Calendar, Clock, User, Mail, Phone, FileText } from 'lucide-react';
import { toast } from 'sonner';
import {
  useGetManagedBooking,
  useCancelManagedBooking,
} from '@workspace/api-client-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export function ManagePage() {
  const params = useParams<{ token: string }>();
  const token = params.token!;

  const { data: booking, isLoading, refetch } = useGetManagedBooking(token);
  const cancelBooking = useCancelManagedBooking();

  const handleCancel = () => {
    cancelBooking.mutate(
      { data: { token } },
      {
        onSuccess: () => {
          toast.success('Booking cancelled successfully');
          refetch();
        },
        onError: () => {
          toast.error('Failed to cancel booking');
        },
      }
    );
  };

  if (isLoading) {
    return (
      <PublicLayout>
        <LoadingSpinner text="Loading booking..." />
      </PublicLayout>
    );
  }

  if (!booking) {
    return (
      <PublicLayout>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold mb-2">Booking not found</h1>
          <p className="text-muted-foreground">
            Please check your confirmation email for the correct link.
          </p>
        </div>
      </PublicLayout>
    );
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      confirmed: 'default',
      completed: 'secondary',
      cancelled: 'destructive',
      no_show: 'destructive',
    };
    return (
      <Badge variant={variants[status] || 'outline'}>
        {status.replace('_', ' ').toUpperCase()}
      </Badge>
    );
  };

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Manage Your Booking</h1>
          <p className="text-muted-foreground">View and manage your appointment details</p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Booking Details</CardTitle>
              {getStatusBadge(booking.status)}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">
                    {format(parseISO(booking.dateTime), 'MMMM d, yyyy')}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Time</p>
                  <p className="font-medium">{format(parseISO(booking.dateTime), 'h:mm a')}</p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <h4 className="font-semibold mb-3">Service</h4>
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium">{booking.service.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {booking.service.durationMinutes} minutes
                  </p>
                </div>
                <p className="font-semibold text-primary">
                  £{(booking.service.priceMinor / 100).toFixed(2)}
                </p>
              </div>
            </div>

            {booking.staff && (
              <div className="border-t pt-4">
                <div className="flex items-start gap-3">
                  <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Staff Member</p>
                    <p className="font-medium">{booking.staff.name}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="border-t pt-4 space-y-3">
              <h4 className="font-semibold">Customer Information</h4>
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="font-medium">{booking.customerName}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{booking.customerEmail}</p>
                </div>
              </div>
              {booking.customerPhone && (
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{booking.customerPhone}</p>
                  </div>
                </div>
              )}
              {booking.notes && (
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Notes</p>
                    <p className="font-medium">{booking.notes}</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {booking.canCancel && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full">
                Cancel Booking
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will cancel your appointment. You will receive a confirmation email.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep Booking</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleCancel}
                  disabled={cancelBooking.isPending}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {cancelBooking.isPending ? 'Cancelling...' : 'Cancel Booking'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        {booking.status === 'cancelled' && (
          <div className="text-center p-6 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground">
              This booking has been cancelled. If you'd like to rebook, please visit the booking page.
            </p>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
