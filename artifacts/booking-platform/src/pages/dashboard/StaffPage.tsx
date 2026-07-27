import { useState } from 'react';
import { Plus, Edit, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import {
  useListStaffProfiles,
  useCreateStaffProfile,
  useUpdateStaffProfile,
  useDeleteStaffProfile,
  getListStaffProfilesQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoadingSpinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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

interface StaffFormData {
  name: string;
  email: string;
  phone: string;
  bio: string;
}

export function StaffPage() {
  const queryClient = useQueryClient();
  const { data: staff, isLoading } = useListStaffProfiles();
  const createStaff = useCreateStaffProfile();
  const updateStaff = useUpdateStaffProfile();
  const deleteStaff = useDeleteStaffProfile();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any | null>(null);
  const [deletingStaffId, setDeletingStaffId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState<StaffFormData>({
    name: '',
    email: '',
    phone: '',
    bio: '',
  });

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      bio: '',
    });
    setEditingStaff(null);
  };

  const handleOpenDialog = (staffMember?: any) => {
    if (staffMember) {
      setEditingStaff(staffMember);
      setFormData({
        name: staffMember.name,
        email: staffMember.email || '',
        phone: staffMember.phone || '',
        bio: staffMember.bio || '',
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
      email: formData.email || undefined,
      phone: formData.phone || undefined,
      bio: formData.bio || undefined,
    };

    if (editingStaff) {
      updateStaff.mutate(
        { id: editingStaff.id, data },
        {
          onSuccess: () => {
            toast.success('Staff member updated successfully');
            queryClient.invalidateQueries({ queryKey: getListStaffProfilesQueryKey() });
            setIsDialogOpen(false);
            resetForm();
          },
          onError: () => {
            toast.error('Failed to update staff member');
          },
        }
      );
    } else {
      createStaff.mutate(
        { data },
        {
          onSuccess: () => {
            toast.success('Staff member added successfully');
            queryClient.invalidateQueries({ queryKey: getListStaffProfilesQueryKey() });
            setIsDialogOpen(false);
            resetForm();
          },
          onError: () => {
            toast.error('Failed to add staff member');
          },
        }
      );
    }
  };

  const handleDelete = () => {
    if (!deletingStaffId) return;
    
    deleteStaff.mutate(
      { id: deletingStaffId },
      {
        onSuccess: () => {
          toast.success('Staff member deleted successfully');
          queryClient.invalidateQueries({ queryKey: getListStaffProfilesQueryKey() });
          setDeletingStaffId(null);
        },
        onError: () => {
          toast.error('Failed to delete staff member');
          setDeletingStaffId(null);
        },
      }
    );
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <LoadingSpinner text="Loading staff..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Staff</h1>
            <p className="text-muted-foreground">Manage your team members</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="h-4 w-4 mr-2" />
                Add Staff Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>{editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}</DialogTitle>
                  <DialogDescription>
                    {editingStaff ? 'Update staff member details' : 'Add a new team member'}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      rows={3}
                      placeholder="A short introduction..."
                    />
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
                    disabled={createStaff.isPending || updateStaff.isPending}
                  >
                    {editingStaff ? 'Update' : 'Add'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {staff && staff.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {staff.map((member) => (
              <div
                key={member.id}
                className="p-6 border rounded-lg bg-card hover:border-primary/50 transition-colors"
              >
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
                      {getInitials(member.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg truncate">{member.name}</h3>
                    {member.email && (
                      <p className="text-sm text-muted-foreground truncate">{member.email}</p>
                    )}
                    {member.phone && (
                      <p className="text-sm text-muted-foreground">{member.phone}</p>
                    )}
                  </div>
                </div>
                {member.bio && (
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{member.bio}</p>
                )}
                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => handleOpenDialog(member)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeletingStaffId(member.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No staff members yet"
            description="Add your first team member to start managing availability"
            action={{
              label: 'Add Staff Member',
              onClick: () => handleOpenDialog(),
            }}
          />
        )}
      </div>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingStaffId} onOpenChange={() => setDeletingStaffId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Staff Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this staff member? This action cannot be undone.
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
