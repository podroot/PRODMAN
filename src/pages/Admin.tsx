import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Plus, Edit, Trash2, ArrowLeft, Key, Download, Upload } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CreateUserDialog } from "@/components/dialogs/CreateUserDialog";
import { EditUserDialog } from "@/components/dialogs/EditUserDialog";
import { EditUserPasswordDialog } from "@/components/dialogs/EditUserPasswordDialog";
import { format } from "date-fns";

const Admin = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editingPassword, setEditingPassword] = useState<any>(null);

  // Redirect if not admin
  if (user?.role !== "admin") {
    navigate("/");
    return null;
  }

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("users")
        .select("*, user_roles(role)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const exportToJSON = () => {
    const exportData = users.map(u => ({
      emp_id: u.emp_id,
      full_name: u.full_name,
      role: u.user_roles?.[0]?.role || "user",
      has_password: !!u.password,
      password_changed_at: u.password_changed_at,
    }));
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `employees_${format(new Date(), "yyyy-MM-dd")}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "Employee data exported successfully" });
  };

  const handleImportJSON = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const jsonData = JSON.parse(e.target?.result as string);
        
        for (const emp of jsonData) {
          const { data: existing } = await supabase
            .from("users")
            .select("id")
            .eq("emp_id", emp.emp_id)
            .single();

          if (!existing) {
            const { data: newUser, error: userError } = await supabase
              .from("users")
              .insert({
                emp_id: emp.emp_id,
                full_name: emp.full_name,
                pin: "0000",
              } as any)
              .select()
              .single();

            if (!userError && newUser) {
              await supabase
                .from("user_roles")
                .insert({
                  user_id: newUser.id,
                  role: emp.role || "user",
                });
            }
          }
        }
        
        queryClient.invalidateQueries({ queryKey: ["users"] });
        toast({ title: "Employee data imported successfully" });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to import JSON file",
          variant: "destructive",
        });
      }
    };
    reader.readAsText(file);
  };

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from("users").delete().eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast({ title: "User deleted successfully" });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate("/")} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Employee Management
              </h1>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={exportToJSON} className="gap-2">
                <Download className="h-4 w-4" />
                Export JSON
              </Button>
              <label htmlFor="import-json">
                <Button variant="outline" className="gap-2" asChild>
                  <span>
                    <Upload className="h-4 w-4" />
                    Import JSON
                  </span>
                </Button>
                <input
                  id="import-json"
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleImportJSON}
                />
              </label>
              <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Add Employee
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee ID</TableHead>
                <TableHead>Full Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Password Last Changed</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.emp_id}</TableCell>
                  <TableCell>{u.full_name || "-"}</TableCell>
                  <TableCell>
                    <Badge variant={u.user_roles?.[0]?.role === "admin" ? "default" : "secondary"}>
                      {u.user_roles?.[0]?.role || "user"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.password ? "default" : "outline"}>
                      {u.password ? "Active" : "Pending Signup"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {u.password_changed_at 
                      ? format(new Date(u.password_changed_at), "MMM dd, yyyy HH:mm")
                      : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingPassword(u)}
                        title="Reset Password"
                      >
                        <Key className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingUser(u)}
                        title="Edit Employee"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteMutation.mutate(u.id)}
                        disabled={u.user_roles?.[0]?.role === "admin"}
                        title="Delete Employee"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </main>

      <CreateUserDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
      {editingUser && (
        <EditUserDialog
          user={editingUser}
          open={!!editingUser}
          onOpenChange={(open) => !open && setEditingUser(null)}
        />
      )}
      {editingPassword && (
        <EditUserPasswordDialog
          user={editingPassword}
          open={!!editingPassword}
          onOpenChange={(open) => !open && setEditingPassword(null)}
        />
      )}
    </div>
  );
};

export default Admin;
