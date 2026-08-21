import { useState } from 'react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import { useOnboardBusiness } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type OnboardingStep = 1 | 2 | 3;

const BUSINESS_TYPES = ['salon', 'barbershop', 'spa', 'beauty', 'wellness', 'other'];
const TIMEZONES = [
  'Europe/London',
  'Europe/Dublin',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Los_Angeles',
];

export function OnboardingPage() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<OnboardingStep>(1);

  // Form state
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [slug, setSlug] = useState('');
  const [timezone, setTimezone] = useState('Europe/London');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const onboardBusiness = useOnboardBusiness();

  const handleNext = () => {
    if (step === 1 && (!businessName || !businessType)) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (step === 2 && (!slug || !timezone)) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (step < 3) {
      setStep((step + 1) as OnboardingStep);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep((step - 1) as OnboardingStep);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail) {
      toast.error('Please provide a contact email');
      return;
    }

    onboardBusiness.mutate(
      {
        data: {
          name: businessName,
          businessType,
          slug,
          timezone,
          currency: 'GBP',
          email: contactEmail,
          phoneE164: contactPhone || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success('Business created successfully!');
          setLocation('/dashboard');
        },
        onError: () => {
          toast.error('Failed to create business. Please try again.');
        },
      }
    );
  };

  // Auto-generate slug from business name
  const handleBusinessNameChange = (value: string) => {
    setBusinessName(value);
    if (!slug) {
      const generatedSlug = value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setSlug(generatedSlug);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-primary mb-2">BookEase</h1>
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-2 rounded-full flex-1 ${s <= step ? 'bg-primary' : 'bg-muted'}`}
                />
              ))}
            </div>
          </div>
          <CardTitle>
            {step === 1 && 'Tell us about your business'}
            {step === 2 && 'Set up your booking page'}
            {step === 3 && 'Contact information'}
          </CardTitle>
          <CardDescription>
            {step === 1 && 'We need some basic information to get started'}
            {step === 2 && 'Choose your unique URL and timezone'}
            {step === 3 && 'How can customers reach you?'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Business Name & Type */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="businessName">Business Name *</Label>
                  <Input
                    id="businessName"
                    value={businessName}
                    onChange={(e) => handleBusinessNameChange(e.target.value)}
                    placeholder="e.g. The Crown Barbershop"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="businessType">Business Type *</Label>
                  <Select value={businessType} onValueChange={setBusinessType} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {BUSINESS_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Step 2: Slug & Timezone */}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="slug">Booking Page URL *</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{window.location.origin}/book/</span>
                    <Input
                      id="slug"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="your-business"
                      className="flex-1"
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    This will be your unique booking page URL
                  </p>
                </div>
                <div>
                  <Label htmlFor="timezone">Timezone *</Label>
                  <Select value={timezone} onValueChange={setTimezone} required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMEZONES.map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {tz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Step 3: Contact Info */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="contactEmail">Contact Email *</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="hello@yourbusiness.com"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="contactPhone">Contact Phone (optional)</Label>
                  <Input
                    id="contactPhone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+44 20 1234 5678"
                  />
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-4">
              {step > 1 ? (
                <Button type="button" variant="outline" onClick={handleBack}>
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Back
                </Button>
              ) : (
                <div />
              )}
              {step < 3 ? (
                <Button type="button" onClick={handleNext}>
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              ) : (
                <Button type="submit" disabled={onboardBusiness.isPending}>
                  {onboardBusiness.isPending ? 'Creating...' : 'Complete Setup'}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
