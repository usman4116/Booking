import { useState } from 'react';
import { Plus, Trash2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import {
  useListAvailabilityRules,
  useCreateAvailabilityRule,
  useDeleteAvailabilityRule,
  useListAvailabilityExceptions,
  useCreateAvailabilityException,
  useDeleteAvailabilityException,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function AvailabilityPage() {
  const qc = useQueryClient();
  const { data: rules = [], isLoading: rulesLoading } = useListAvailabilityRules();
  const { data: exceptions = [], isLoading: excLoading } = useListAvailabilityExceptions({});
  const createRule = useCreateAvailabilityRule();
  const deleteRule = useDeleteAvailabilityRule();
  const createException = useCreateAvailabilityException();
  const deleteException = useDeleteAvailabilityException();

  const [ruleOpen, setRuleOpen] = useState(false);
  const [excOpen, setExcOpen] = useState(false);

  const [ruleForm, setRuleForm] = useState({ dayOfWeek: '1', localStartTime: '09:00', localEndTime: '17:00', effectiveFrom: new Date().toISOString().slice(0, 10) });
  const [excForm, setExcForm] = useState({ exceptionType: 'closed', startsAt: '', endsAt: '', reason: '' });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['listAvailabilityRules'] });
    qc.invalidateQueries({ queryKey: ['listAvailabilityExceptions'] });
  };

  const handleCreateRule = () => {
    createRule.mutate(
      { data: { ...ruleForm, dayOfWeek: Number(ruleForm.dayOfWeek) } as any },
      {
        onSuccess: () => { toast.success('Rule created'); setRuleOpen(false); invalidate(); },
        onError: () => toast.error('Failed to create rule'),
      }
    );
  };

  const handleDeleteRule = (id: string) => {
    deleteRule.mutate({ id }, {
      onSuccess: () => { toast.success('Rule deleted'); invalidate(); },
    });
  };

  const handleCreateException = () => {
    createException.mutate(
      { data: excForm as any },
      {
        onSuccess: () => { toast.success('Exception created'); setExcOpen(false); invalidate(); },
        onError: () => toast.error('Failed to create exception'),
      }
    );
  };

  const handleDeleteException = (id: string) => {
    deleteException.mutate({ id }, {
      onSuccess: () => { toast.success('Exception deleted'); invalidate(); },
    });
  };

  if (rulesLoading || excLoading) {
    return <DashboardLayout><LoadingSpinner text="Loading availability..." /></DashboardLayout>;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Availability</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Set your regular hours and block out exceptions</p>
          </div>
        </div>

        {/* Recurring rules */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Recurring Hours</CardTitle>
            <Button size="sm" onClick={() => setRuleOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" />Add Rule
            </Button>
          </CardHeader>
          <CardContent>
            {rules.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4 text-center">No recurring rules set. Add hours to start accepting bookings.</p>
            ) : (
              <div className="space-y-2">
                {rules.map((rule: any) => (
                  <div key={rule.id} className="flex items-center justify-between p-3 rounded-md bg-muted/40">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-xs">{DAYS[rule.dayOfWeek]}</Badge>
                      <span className="text-sm font-medium">{rule.localStartTime} – {rule.localEndTime}</span>
                      {rule.staffDisplayName && <span className="text-xs text-muted-foreground">{rule.staffDisplayName}</span>}
                    </div>
                    <button onClick={() => handleDeleteRule(rule.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Exceptions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Exceptions & Closures</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setExcOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" />Add Exception
            </Button>
          </CardHeader>
          <CardContent>
            {exceptions.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4 text-center">No exceptions. Add holidays, closures, or blocked time.</p>
            ) : (
              <div className="space-y-2">
                {(exceptions as any[]).map((ex: any) => (
                  <div key={ex.id} className="flex items-center justify-between p-3 rounded-md bg-muted/40">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs capitalize">{ex.exceptionType.replace(/_/g, ' ')}</Badge>
                        {ex.staffDisplayName && <span className="text-xs text-muted-foreground">{ex.staffDisplayName}</span>}
                      </div>
                      <p className="text-sm mt-1">
                        {new Date(ex.startsAt).toLocaleString()} → {new Date(ex.endsAt).toLocaleString()}
                      </p>
                      {ex.reason && <p className="text-xs text-muted-foreground mt-0.5">{ex.reason}</p>}
                    </div>
                    <button onClick={() => handleDeleteException(ex.id)} className="text-muted-foreground hover:text-destructive transition-colors ml-4">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Rule Dialog */}
      <Dialog open={ruleOpen} onOpenChange={setRuleOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Recurring Rule</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Day of Week</Label>
              <Select value={ruleForm.dayOfWeek} onValueChange={(v) => setRuleForm(f => ({ ...f, dayOfWeek: v }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DAYS.map((d, i) => <SelectItem key={i} value={String(i)}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Time</Label>
                <Input type="time" value={ruleForm.localStartTime} onChange={e => setRuleForm(f => ({ ...f, localStartTime: e.target.value }))} className="mt-1.5" />
              </div>
              <div>
                <Label>End Time</Label>
                <Input type="time" value={ruleForm.localEndTime} onChange={e => setRuleForm(f => ({ ...f, localEndTime: e.target.value }))} className="mt-1.5" />
              </div>
            </div>
            <div>
              <Label>Effective From</Label>
              <Input type="date" value={ruleForm.effectiveFrom} onChange={e => setRuleForm(f => ({ ...f, effectiveFrom: e.target.value }))} className="mt-1.5" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setRuleOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateRule} disabled={createRule.isPending}>
                {createRule.isPending ? 'Creating…' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Exception Dialog */}
      <Dialog open={excOpen} onOpenChange={setExcOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Exception</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Type</Label>
              <Select value={excForm.exceptionType} onValueChange={(v) => setExcForm(f => ({ ...f, exceptionType: v }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['closed', 'open_override', 'break', 'leave', 'manual_block'].map(t => (
                    <SelectItem key={t} value={t}>{t.replace(/_/g, ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Starts At</Label>
                <Input type="datetime-local" value={excForm.startsAt} onChange={e => setExcForm(f => ({ ...f, startsAt: e.target.value }))} className="mt-1.5" />
              </div>
              <div>
                <Label>Ends At</Label>
                <Input type="datetime-local" value={excForm.endsAt} onChange={e => setExcForm(f => ({ ...f, endsAt: e.target.value }))} className="mt-1.5" />
              </div>
            </div>
            <div>
              <Label>Reason (optional)</Label>
              <Input value={excForm.reason} onChange={e => setExcForm(f => ({ ...f, reason: e.target.value }))} className="mt-1.5" placeholder="e.g. Bank holiday" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setExcOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateException} disabled={createException.isPending}>
                {createException.isPending ? 'Creating…' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
