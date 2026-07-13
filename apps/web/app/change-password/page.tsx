"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Loader2, Eye, EyeOff } from "lucide-react";
import { authService } from "@/services/auth.service";
import { NotificationService } from "@/services/notification.service";
import { useAuthStore } from "@/store/auth-store";

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, setMustChangePassword } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (!user) {
      router.push("/login");
    }
  }, [router, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.currentPassword || !form.newPassword) {
      await NotificationService.warningDialog(
        "Campos requeridos",
        "Debes completar la contraseña actual y la nueva contraseña.",
      );
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      await NotificationService.warningDialog(
        "Contraseñas diferentes",
        "La nueva contraseña y su confirmación no coinciden.",
      );
      return;
    }

    setIsLoading(true);

    try {
      const { currentPassword, newPassword } = form;
      await authService.changePassword({ currentPassword, newPassword });
      setMustChangePassword(false);
      NotificationService.success("Contraseña actualizada correctamente", 3000);
      router.replace("/dashboard");
    } catch (error: any) {
      await NotificationService.errorDialog(
        "No se pudo actualizar",
        error.message || "Verifica la contraseña actual e inténtalo de nuevo.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/wallpaper.jpg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900/80 via-slate-900/70 to-blue-900/60" />

      <div className="glass-card-static w-full max-w-md p-8 relative z-10">
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-full overflow-hidden shadow-lg shadow-white/20 mb-4 bg-white/20 backdrop-blur-sm">
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600">
              <span className="text-xl font-bold text-white">SF</span>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-center text-white drop-shadow-lg">
            StaffFlow — Cambio de contraseña
          </h1>
          <p className="text-white/80 text-center mt-2 text-sm drop-shadow-md">
            Debes definir una nueva contraseña antes de entrar al sistema.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="current-password" className="text-sm font-medium text-white/90 ml-1 drop-shadow-md">
              Contraseña actual
            </label>
            <div className="relative">
              <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                id="current-password"
                type={showCurrentPassword ? "text" : "password"}
                value={form.currentPassword}
                autoComplete="current-password"
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                className="glass-input pl-12 pr-12 bg-white/90 border-white/40 text-slate-800 placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 transition-colors"
              >
                {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="new-password" className="text-sm font-medium text-white/90 ml-1 drop-shadow-md">
              Nueva contraseña
            </label>
            <div className="relative">
              <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                id="new-password"
                type={showNewPassword ? "text" : "password"}
                value={form.newPassword}
                autoComplete="new-password"
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                className="glass-input pl-12 pr-12 bg-white/90 border-white/40 text-slate-800 placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 transition-colors"
              >
                {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            <p className="text-xs text-white/70 ml-1">Mínimo 8 caracteres.</p>
          </div>

          <div className="space-y-2">
            <label htmlFor="confirm-password" className="text-sm font-medium text-white/90 ml-1 drop-shadow-md">
              Confirmar nueva contraseña
            </label>
            <div className="relative">
              <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                id="confirm-password"
                type={showNewPassword ? "text" : "password"}
                value={form.confirmPassword}
                autoComplete="new-password"
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="glass-input pl-12 pr-12 bg-white/90 border-white/40 text-slate-800 placeholder:text-slate-400"
              />
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="glass-button w-full mt-8">
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Actualizando...
              </>
            ) : (
              "Guardar nueva contraseña"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
