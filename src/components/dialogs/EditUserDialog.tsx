import { useState, useEffect } from "react";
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

interface EditUserDialogProps {
  user: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditUserDialog = ({ user, open, onOpenChange }: EditUserDialogProps) => {
  const queryClient = useQueryClient();
  const [username, setUsername] = useState(user.username);
  const [pin, setPin] = useState("");
  const [fullName, setFullName] = useState(user.full_name || "");
  const [role, setRole] = useState<"admin" | "user">(user.role);

  // Handle PIN input - only allow numeric digits, max 4 digits
  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow numeric digits (0-9) and limit to 4 characters
    const numericValue = value.replace(/[^0-9]/g, '').slice(0, 4);
    setPin(numericValue);
  };

  useEffect(() => {
    setUsername(user.username);
    setFullName(user.full_name || "");
    setRole(user.role);
    setPin("");
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const updates: any = {
        username,
        full_name: fullName || null,
        role,
      };

      if (pin) {
        if (pin.length !== 4 || !/^\d+$/.test(pin)) {
          throw new Error("PIN must be exactly 4 digits");
        }
        updates.pin = pin;
      }

      const { error } = await supabase
        .from("users")
        .update(updates)
        .eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast({ title: "User updated successfully" });
      onOpenChange(false);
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
          <DialogTitle>Edit User</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pin">New PIN (Leave empty to keep current)</Label>
            <Input
              id="pin"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{4}"
              value={pin}
              onChange={handlePinChange}
              maxLength={4}
              placeholder="Enter 4-digit PIN"
              className="font-mono text-center text-lg tracking-widest"
            />
            {pin.length > 0 && pin.length < 4 && (
              <p className="text-xs text-muted-foreground">
                {4 - pin.length} digit{4 - pin.length !== 1 ? 's' : ''} remaining
              </p>
            )}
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
          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Select value={role} onValueChange={(value: any) => setRole(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={() => updateMutation.mutate()}
            disabled={updateMutation.isPending}
            className="w-full"
          >
            Update User
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
