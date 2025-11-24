import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateUserDialog = ({ open, onOpenChange }: CreateUserDialogProps) => {
  const queryClient = useQueryClient();
  const [empId, setEmpId] = useState("");
  const [fullName, setFullName] = useState("");

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!empId) {
        throw new Error("Employee ID is required");
      }

      // Insert user without PIN or password - they will set these during signup
      const { data: userData, error: userError } = await supabase
        .from("users")
        .insert({
          emp_id: empId,
          full_name: fullName || null,
          pin: "0000", // Temporary PIN, will be set during signup
        } as any)
        .select()
        .single();
      
      if (userError) throw userError;

      // Insert default role as 'user'
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({
          user_id: userData.id,
          role: "user",
        });
      
      if (roleError) throw roleError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast({ title: "Employee added successfully. They can now sign up." });
      onOpenChange(false);
      setEmpId("");
      setFullName("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="empId">Employee ID</Label>
            <Input
              id="empId"
              value={empId}
              onChange={(e) => setEmpId(e.target.value)}
              placeholder="Enter employee ID"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name (Optional)</Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter full name"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Employee will set their own PIN and password during signup.
          </p>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            className="w-full"
          >
            Add Employee
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
