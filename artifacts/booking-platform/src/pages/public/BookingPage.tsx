import { useState, useMemo } from 'react';
import { useParams } from 'wouter';
import { format, addDays, startOfWeek, parse } from 'date-fns';
import { Check, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { toast } from 'sonner';
import {
  useGetPublicBusiness,
  useListPublicServices,
  useListPublicStaff,
  useGetPublicAvailability,
  useCreatePublicBooking,
  getGetPublicBusinessQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type Step = 'service' | 'staff' | 'datetime' | 'details' | 'confirmation';

export function BookingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug!;
  const queryClient = useQueryClient();

  const { data: business, isLoading: businessLoading } = useGetPublicBusiness(slug);
  const { data: services, isLoading: servicesLoading } = useListPublicServices(slug);
  const { data: staffProfiles, isLoading: staffLoading } = useListPublicStaff(slug);

  const [step, setStep] = useState<Step>('service');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmationToken, setConfirmationToken] = useState<string | null>(null);

  const createBooking = useCreatePublicBooking();

  // Get availability for selected date
  const { data: availability } = useGetPublicAvailability(
    slug,
    {
      startDate: selectedDate || '',
      serviceId: selectedServiceId || '',
      staffProfileId: selectedStaffId || undefined,
      endDate: selectedDate || '',
    },
    {
      query: {
        enabled: !!selectedDate && !!selectedServiceId,
        queryKey: ['public-availability', slug, selectedDate, selectedServiceId, selectedStaffId],
      },
    }
  );

  // Group services by category
  const groupedServices = useMemo(() => {
    if (!services) return {};
    return services.reduce((acc, service) => {
     const category = service.categoryName || 'General';
      if (!acc[category]) acc[category] = [];
      acc[category].push(service);
      return acc;
    }, {} as Record<string, typeof services>);
  }, [services]);

  const selectedService = services?.find((s) => s.id === selectedServiceId);
  const selectedStaff = staffProfiles?.find((s) => s.id === selectedStaffId);

  // Generate dates for next 4 weeks
  const availableDates = useMemo(() => {
    const dates = [];
    const start = startOfWeek(new Date(), { weekStartsOn: 1 });
    for (let i = 0; i < 28; i++) {
      dates.push(format(addDays(start, i), 'yyyy-MM-dd'));
    }
    return dates;
  }, []);

  const handleServiceSelect = (serviceId: number) => {
    setSelectedServiceId(serviceId);
    if (staffProfiles && staffProfiles.length <= 1) {
      setSelectedStaffId(staffProfiles[0]?.id || null);
      setStep('datetime');
    } else {
      setStep('staff');
    }
  };

  const handleStaffSelect = (staffId: string | null) => {
    setSelectedStaffId(staffId);
    setStep('datetime');
  };

  const handleDateTimeSelect = (date: string, time: string) => {
    setSelectedDate(date);
    setSelectedTime(time);
    setStep('details');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServiceId || !selectedDate || !selectedTime) return;

    createBooking.mutate(
      {
        data: {
          serviceId: selectedServiceId,
           staffProfileId: selectedStaffId || undefined,
           startsAt: new Date(`${selectedDate}T${selectedTime}`).toISOString(),
          customerName,
          customerEmail,
          customerPhone: customerPhone || undefined,
           customerNote: notes || undefined,
           idempotencyKey: crypto.randomUUID(),
        },
      },
      {
        onSuccess: (data) => {
          setConfirmationToken(data.token);
          setStep('confirmation');
          toast.success('Booking confirmed!');
        },
        onError: () => {
          toast.error('Failed to create booking. Please try again.');
        },
      }
    );
  };

  if (businessLoading || servicesLoading || staffLoading) {
    return (
      <PublicLayout>
        <LoadingSpinner text="Loading booking information..." />
      </PublicLayout>
    );
  }

  if (!business) {
    return (
      <PublicLayout>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold">Business not found</h1>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">{business.name}</h1>
          <p className="text-muted-foreground">Book your appointment</p>
        </div>

        {/* Progress indicator */}
        <div className="mb-8 flex items-center gap-2">
          {['service', 'staff', 'datetime', 'details', 'confirmation'].map((s, idx) => (
            <div key={s} className="flex items-center flex-1">
              <div
                className={cn(
                  'h-2 rounded-full flex-1',
                  step === s || (idx < ['service', 'staff', 'datetime', 'details', 'confirmation'].indexOf(step))
                    ? 'bg-primary'
                    : 'bg-muted'
                )}
              />
            </div>
          ))}
        </div>

        {/* Step: Service Selection */}
        {step === 'service' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold">Select a Service</h2>
            {Object.entries(groupedServices).map(([category, categoryServices]) => (
              <div key={category} className="space-y-3">
                <h3 className="text-lg font-medium text-muted-foreground">{category}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {categoryServices.map((service) => (
                    <Card
                      key={service.id}
                      className="cursor-pointer hover:border-primary transition-colors"
                      onClick={() => handleServiceSelect(service.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-semibold">{service.name}</h4>
                          <span className="font-semibold text-primary">
                            £{(service.priceMinor / 100).toFixed(2)}
                          </span>
                        </div>
                        {service.description && (
                          <p className="text-sm text-muted-foreground mb-2">{service.description}</p>
                        )}
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {service.durationMinutes} min
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Step: Staff Selection */}
        {step === 'staff' && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => setStep('service')}>
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
              <h2 className="text-2xl font-semibold">Select Staff Member</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card
                className="cursor-pointer hover:border-primary transition-colors"
                onClick={() => handleStaffSelect(null)}
              >
                <CardContent className="p-6 text-center">
                  <p className="font-medium">No Preference</p>
                  <p className="text-sm text-muted-foreground">First available</p>
                </CardContent>
              </Card>
              {staffProfiles?.map((staff) => (
                <Card
                  key={staff.id}
                  className="cursor-pointer hover:border-primary transition-colors"
                  onClick={() => handleStaffSelect(staff.id)}
                >
                  <CardContent className="p-6">
                    <h4 className="font-semibold mb-1">{staff.name}</h4>
                    {staff.bio && (
                      <p className="text-sm text-muted-foreground">{staff.bio}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Step: Date & Time Selection */}
        {step === 'datetime' && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => setStep(staffProfiles && staffProfiles.length > 1 ? 'staff' : 'service')}>
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
              <h2 className="text-2xl font-semibold">Select Date & Time</h2>
            </div>

            {/* Date picker */}
            <div>
              <h3 className="text-sm font-medium mb-3">Select Date</h3>
              <div className="grid grid-cols-7 gap-2">
                {availableDates.map((date) => {
                  const dateObj = parse(date, 'yyyy-MM-dd', new Date());
                  return (
                    <button
                      key={date}
                      onClick={() => setSelectedDate(date)}
                      className={cn(
                        'p-2 rounded-md text-sm transition-colors',
                        selectedDate === date
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-card border border-border hover:border-primary'
                      )}
                    >
                      <div className="text-xs text-muted-foreground">{format(dateObj, 'EEE')}</div>
                      <div className="font-medium">{format(dateObj, 'd')}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time slots */}
            {selectedDate && (
              <div>
                <h3 className="text-sm font-medium mb-3">
                  Available times for {format(parse(selectedDate, 'yyyy-MM-dd', new Date()), 'MMMM d, yyyy')}
                </h3>
                {availability && availability.length > 0 ? (
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {availability.map((slot) => (
                      <Button
                        key={slot.time}
                        variant={selectedTime === slot.time ? 'default' : 'outline'}
                        onClick={() => handleDateTimeSelect(selectedDate, slot.time)}
                        className="h-auto py-3"
                      >
                        {slot.time}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No available times for this date</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Step: Customer Details */}
        {step === 'details' && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => setStep('datetime')}>
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
              <h2 className="text-2xl font-semibold">Your Details</h2>
            </div>

            {/* Booking summary */}
            <Card className="bg-muted/50">
              <CardContent className="p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Service</span>
                  <span className="text-sm font-medium">{selectedService?.name}</span>
                </div>
                {selectedStaff && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Staff</span>
                    <span className="text-sm font-medium">{selectedStaff.name}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Date & Time</span>
                  <span className="text-sm font-medium">
                    {selectedDate && format(parse(selectedDate, 'yyyy-MM-dd', new Date()), 'MMM d, yyyy')} at {selectedTime}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="font-medium">Total</span>
                  <span className="font-semibold text-primary">
                    £{selectedService ? (selectedService.priceMinor / 100).toFixed(2) : '0.00'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>
              <Button type="submit" className="w-full" disabled={createBooking.isPending}>
                {createBooking.isPending ? 'Confirming...' : 'Confirm Booking'}
              </Button>
            </form>
          </div>
        )}

        {/* Step: Confirmation */}
        {step === 'confirmation' && confirmationToken && (
          <div className="text-center space-y-6 py-8">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Check className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Booking Confirmed!</h2>
              <p className="text-muted-foreground">
                Your appointment has been successfully booked.
              </p>
            </div>
            <Card>
              <CardContent className="p-6 space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Service</span>
                  <span className="text-sm font-medium">{selectedService?.name}</span>
                </div>
                {selectedStaff && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Staff</span>
                    <span className="text-sm font-medium">{selectedStaff.name}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Date & Time</span>
                  <span className="text-sm font-medium">
                    {selectedDate && format(parse(selectedDate, 'yyyy-MM-dd', new Date()), 'MMM d, yyyy')} at {selectedTime}
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t">
                  <span className="text-sm text-muted-foreground">Confirmation</span>
                  <span className="text-sm font-mono">{confirmationToken.slice(0, 8).toUpperCase()}</span>
                </div>
              </CardContent>
            </Card>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                A confirmation email has been sent to {customerEmail}
              </p>
              <Button
                variant="outline"
                onClick={() => (window.location.href = `/manage/${confirmationToken}`)}
              >
                Manage Booking
              </Button>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
