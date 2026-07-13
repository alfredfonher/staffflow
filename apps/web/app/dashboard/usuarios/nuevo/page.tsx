"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { UserRole } from "@/types";
import { usuariosService } from "@/services/usuarios.service";
import { NotificationService } from "@/services/notification.service";
import { useAuthStore } from "@/store/auth-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function NuevoUsuarioPage() {
  const router = useRouter();
  const { hasRole } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    nombre: "",
    apellidos: "",
    rol: "OPERADOR" as UserRole,
  });

  const isAdmin = hasRole(["ADMIN"]);

  useEffect(() => {
    if (!isAdmin) {
      NotificationService.error("You do not have permission to create users.");
      router.replace("/dashboard");
    }
  }, [isAdmin, router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const user = await usuariosService.create({
        ...form,
        mustChangePassword: true,
        activo: true,
      });
      NotificationService.success("User created successfully.");
      router.push(`/dashboard/usuarios/${user.id}`);
    } catch (error: any) {
      NotificationService.error(error?.message || "Could not create user.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAdmin) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Create User</h2>
        <p className="text-muted-foreground">Create an account for a system user.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>User information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="nombre">First name</Label>
                <Input
                  id="nombre"
                  value={form.nombre}
                  onChange={(event) => setForm({ ...form, nombre: event.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="apellidos">Last name</Label>
                <Input
                  id="apellidos"
                  value={form.apellidos}
                  onChange={(event) => setForm({ ...form, apellidos: event.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={form.username}
                  onChange={(event) => setForm({ ...form, username: event.target.value })}
                  minLength={3}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Temporary password</Label>
                <Input
                  id="password"
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  minLength={8}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={form.rol} onValueChange={(rol: UserRole) => setForm({ ...form, rol })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ADMIN">ADMIN</SelectItem>
                    <SelectItem value="OPERADOR">OPERADOR</SelectItem>
                    <SelectItem value="CONSULTA">CONSULTA</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
              New accounts are active and must change their temporary password on first login.
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/usuarios")}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Create User
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
