import { useState } from 'react';
import { Plus, Edit, Trash2, Scissors } from 'lucide-react';
import { toast } from 'sonner';
import {
  useListServices,
  useCreateService,
  useUpdateService,
  useDeleteService,
  getListServicesQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ServiceFormData {
  name: string;
  description: string;
  category: string;
  durationMinutes: number;
  priceMinor: number;
}

export function ServicesPage() {
  const queryClient = useQueryClient();
  const { data: services, isLoading } = useListServices();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const deleteService = useDeleteService();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<any | null>(null);
  const [deletingServiceId, setDeletingServiceId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState<ServiceFormData>({
    name: '',
    description: '',
    category: '',
    durationMinutes: 30,
    priceMinor: 0,
  });

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      durationMinutes: 30,
      priceMinor: 0,
    });
    setEditingService(null);
  };

  const handleOpenDialog = (service?: any) => {
    if (service) {
      setEditingService(service);
      setFormData({
        name: service.name,
        description: service.description || '',
        category: service.category || '',
        durationMinutes: service.durationMinutes,
        priceMinor: service.priceMinor,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = {
      ...formData,
      description: formData.description || undefined,
      category: formData.category || undefined,
    };

    if (editingService) {
      updateService.mutate(
        { id: editingService.id, data },
        {
          onSuccess: () => {
            toast.success('Service updated successfully');
            queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
            setIsDialogOpen(false);
            resetForm();
          },
          onError: () => {
            toast.error('Failed to update service');
          },
        }
      );
    } else {
      createService.mutate(
        { data },
        {
          onSuccess: () => {
            toast.success('Service created successfully');
            queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
            setIsDialogOpen(false);
            resetForm();
          },
          onError: () => {
            toast.error('Failed to create service');
          },
        }
      );
    }
  };

  const handleDelete = () => {
    if (!deletingServiceId) return;
    
    deleteService.mutate(
      { id: deletingServiceId },
      {
        onSuccess: () => {
          toast.success('Service deleted successfully');
          queryClient.invalidateQueries({ queryKey: getListServicesQueryKey() });
          setDeletingServiceId(null);
        },
        onError: () => {
          toast.error('Failed to delete service');
          setDeletingServiceId(null);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <LoadingSpinner text="Loading services..." />
      </DashboardLayout>
    );
  }

  // Group services by category
  const groupedServices = services?.reduce((acc, service) => {
    const category = service.category || 'General';
    if (!acc[category]) acc[category] = [];
    acc[category].push(service);
    return acc;
  }, {} as Record<string, typeof services>);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Services</h1>
            <p className="text-muted-foreground">Manage your service offerings</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="h-4 w-4 mr-2" />
                Add Service
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>{editingService ? 'Edit Service' : 'Add Service'}</DialogTitle>
                  <DialogDescription>
                    {editingService ? 'Update service details' : 'Create a new service offering'}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="name">Service Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Input
                      id="category"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      placeholder="e.g. Hair, Nails, Spa"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="duration">Duration (minutes) *</Label>
                      <Input
                        id="duration"
                        type="number"
                        min="5"
                        step="5"
                        value={formData.durationMinutes}
                        onChange={(e) =>
                          setFormData({ ...formData, durationMinutes: Number(e.target.value) })
                        }
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="price">Price (£) *</Label>
                      <Input
                        id="price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={(formData.priceMinor / 100).toFixed(2)}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            priceMinor: Math.round(Number(e.target.value) * 100),
                          })
                        }
                        required
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsDialogOpen(false);
                      resetForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createService.isPending || updateService.isPending}
                  >
                    {editingService ? 'Update' : 'Create'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {services && services.length > 0 ? (
          <div className="space-y-8">
            {Object.entries(groupedServices || {}).map(([category, categoryServices]) => (
              <div key={category} className="space-y-4">
                <h2 className="text-xl font-semibold">{category}</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categoryServices.map((service) => (
                    <div
                      key={service.id}
                      className="p-5 border rounded-lg bg-card hover:border-primary/50 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-semibold text-lg">{service.name}</h3>
                        <span className="font-semibold text-primary">
                          £{(service.priceMinor / 100).toFixed(2)}
                        </span>
                      </div>
                      {service.description && (
                        <p className="text-sm text-muted-foreground mb-3">{service.description}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="text-xs">
                          {service.durationMinutes} min
                        </Badge>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenDialog(service)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeletingServiceId(service.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Scissors}
            title="No services yet"
            description="Add your first service to start accepting bookings"
            action={{
              label: 'Add Service',
              onClick: () => handleOpenDialog(),
            }}
          />
        )}
      </div>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingServiceId} onOpenChange={() => setDeletingServiceId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Service</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this service? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
