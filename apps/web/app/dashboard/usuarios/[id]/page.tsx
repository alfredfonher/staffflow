"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ManagedUser } from "@/types";
import { usuariosService } from "@/services/usuarios.service";
import { NotificationService } from "@/services/notification.service";
import { useAuthStore } from "@/store/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatDate(value?: string | null) {
  if (!value) return "Never";
  return new Date(value).toLocaleString();
}

export default function UsuarioDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { hasRole } = useAuthStore();
  const [user, setUser] = useState<ManagedUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAdmin = hasRole(["ADMIN"]);

  useEffect(() => {
    if (!isAdmin) {
      NotificationService.error("You do not have permission to view users.");
      router.replace("/dashboard");
    }
  }, [isAdmin, router]);

  useEffect(() => {
    if (!isAdmin || !params.id) return;

    const loadUser = async () => {
      try {
        setIsLoading(true);
        setUser(await usuariosService.getById(params.id));
      } catch (error) {
        NotificationService.error("Could not load user details.");
        router.push("/dashboard/usuarios");
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();
  }, [isAdmin, params.id, router]);

  if (!isAdmin) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button variant="ghost" onClick={() => router.push("/dashboard/usuarios")}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Users
      </Button>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : user ? (
        <Card>
          <CardHeader>
            <CardTitle>{user.nombre} {user.apellidos}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Info label="Username" value={user.username} />
              <Info label="Email" value={user.email} />
              <Info label="Role" value={<Badge variant="secondary">{user.rol}</Badge>} />
              <Info
                label="Status"
                value={<Badge variant={user.activo ? "success" : "secondary"}>{user.activo ? "Active" : "Inactive"}</Badge>}
              />
              <Info label="Must change password" value={user.mustChangePassword ? "Yes" : "No"} />
              <Info label="Last access" value={formatDate(user.ultimoAcceso)} />
              <Info label="Created" value={formatDate(user.createdAt)} />
              <Info label="Updated" value={formatDate(user.updatedAt)} />
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-1 font-medium">{value}</div>
    </div>
  );
}
