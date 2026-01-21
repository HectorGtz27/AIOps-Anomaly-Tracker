import { useState, useEffect } from 'react';
import { getAllUsers, getRoles, updateUserRole, createUser, deleteUser, type User, type Role } from '@/api/users';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useUserRoles } from '@/hooks/useUserRoles';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { toast } from 'sonner';

function Configuration() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingUsers, setUpdatingUsers] = useState<Set<number>>(new Set());
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [deletingUsers, setDeletingUsers] = useState<Set<number>>(new Set());
  const [newUserForm, setNewUserForm] = useState({
    email: '',
    password: '',
    role_id: 2, // Default to analista
  });
  const { profile } = useUserRoles();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch users and roles in parallel
        const [usersResponse, rolesResponse] = await Promise.all([
          getAllUsers(),
          getRoles()
        ]);
        
        if (usersResponse.success) {
          setUsers(usersResponse.users);
        } else {
          setError(usersResponse.error || 'Error al cargar los usuarios');
        }
        
        if (rolesResponse.success) {
          setRoles(rolesResponse.roles);
        } else {
          console.error('Error loading roles:', rolesResponse.error);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar los datos');
        console.error('Error loading data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await getAllUsers();
      if (response.success) {
        setUsers(response.users);
      } else {
        setError(response.error || 'Error loading users');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading users');
      console.error('Error loading users:', err);
    }
  };

  const handleRoleChange = async (userId: number, newRoleId: number) => {
    // Check if role is actually changing
    const user = users.find(u => u.user_id === userId);
    if (user && user.role_id === newRoleId) {
      return; // No change needed
    }

    setUpdatingUsers(prev => new Set(prev).add(userId));

    try {
      const response = await updateUserRole(userId, newRoleId);
      
      if (response.success) {
        // Refetch users to get updated "assigned_by" field
        await fetchUsers();
        
        toast.success('Rol actualizado correctamente');
      } else {
        throw new Error(response.error || 'Error al actualizar el rol');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al actualizar el rol';
      toast.error(errorMessage);
      console.error('Error updating user role:', err);
    } finally {
      setUpdatingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const getRoleDisplayName = (roleName: string): string => {
    if (roleName === 'administrador') return 'Administrador';
    if (roleName === 'analista') return 'Analista';
    return roleName.charAt(0).toUpperCase() + roleName.slice(1);
  };

  const handleCreateUser = async () => {
    if (!newUserForm.email || !newUserForm.password) {
      toast.error('Please fill in all fields.');
      return;
    }

    if (newUserForm.password.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setCreatingUser(true);

    try {
      const response = await createUser({
        email: newUserForm.email,
        password: newUserForm.password,
        role_id: newUserForm.role_id,
      });

      if (response.success) {
        toast.success('User created successfully');
        setIsCreateUserOpen(false);
        setNewUserForm({ email: '', password: '', role_id: 2 });
        // Refresh users list
        await fetchUsers();
      } else {
        throw new Error(response.error || 'Error creating user');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error creating user';
      toast.error(errorMessage);
      console.error('Error creating user:', err);
    } finally {
      setCreatingUser(false);
    }
  };

  const handleDeleteUser = async (userId: number, userEmail: string) => {
    // Check if trying to delete own account
    if (profile?.user.user_id === userId) {
      toast.error('You cannot delete your own account');
      return;
    }

    // Confirm deletion
    const confirmed = window.confirm(
      `¿Are you sure you want to delete user "${userEmail}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    setDeletingUsers(prev => new Set(prev).add(userId));

    try {
      const response = await deleteUser(userId);

      if (response.success) {
        toast.success('User deleted successfully');
        // Refresh users list
        await fetchUsers();
      } else {
        throw new Error(response.error || 'Error deleting user');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error deleting user';
      toast.error(errorMessage);
      console.error('Error deleting user:', err);
    } finally {
      setDeletingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 text-gray-400 mx-auto mb-4 animate-spin" />
            <p className="text-gray-600">Loading users...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error</h3>
            <p className="text-gray-600 mb-4">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Configuration</h1>
        </div>
        <Sheet open={isCreateUserOpen} onOpenChange={setIsCreateUserOpen}>
          <SheetTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2 " />
              Create User
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Create new user</SheetTitle>
              <SheetDescription>
                Creates a new user in the system. The user will be able to log in with the email and password provided.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6 space-y-4 p-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="user@example.com"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  disabled={creatingUser}
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  disabled={creatingUser}
                />
              </div>
              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">
                  Role
                </label>
                <Select
                  value={newUserForm.role_id.toString()}
                  onValueChange={(value) => setNewUserForm({ ...newUserForm, role_id: parseInt(value) })}
                  disabled={creatingUser}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.role_id} value={role.role_id.toString()}>
                        {getRoleDisplayName(role.role_name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleCreateUser}
                  disabled={creatingUser}
                  className="flex-1"
                >
                  {creatingUser ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create User'
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsCreateUserOpen(false)}
                  disabled={creatingUser}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Email</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Role</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Created by</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Role assigned by</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-500">
                      No registered users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.user_id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-900">{user.email}</td>
                      <td className="py-3 px-4">
                        <Select
                          value={user.role_id?.toString() || ''}
                          onValueChange={(value) => handleRoleChange(user.user_id, parseInt(value))}
                          disabled={updatingUsers.has(user.user_id)}
                        >
                          <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Seleccionar rol" />
                          </SelectTrigger>
                          <SelectContent>
                            {roles.map((role) => (
                              <SelectItem key={role.role_id} value={role.role_id.toString()}>
                                {getRoleDisplayName(role.role_name)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {updatingUsers.has(user.user_id) && (
                          <Loader2 className="inline-block ml-2 h-4 w-4 animate-spin text-gray-400" />
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600">{user.created_by || 'System'}</td>
                      <td className="py-3 px-4 text-gray-600">{user.assigned_by || 'System'}</td>
                      <td className="py-3 px-4">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteUser(user.user_id, user.email)}
                          disabled={deletingUsers.has(user.user_id) || profile?.user.user_id === user.user_id}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          title={profile?.user.user_id === user.user_id ? 'You cannot delete your own account' : 'Delete user'}
                        >
                          {deletingUsers.has(user.user_id) ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default Configuration;