import { NotificationService } from "./notification.service";

// Mock sweetalert2
jest.mock("sweetalert2", () => ({
  fire: jest.fn().mockResolvedValue({ isConfirmed: true, value: "test" }),
  showLoading: jest.fn(),
  close: jest.fn(),
}));

// Mock react-hot-toast
const mockDismiss = jest.fn();
const mockSuccess = jest.fn().mockReturnValue("toast-id-1");
const mockError = jest.fn().mockReturnValue("toast-id-2");
const mockLoading = jest.fn().mockReturnValue("toast-id-6");
const mockPromise = jest.fn().mockResolvedValue("toast-id-5");
const mockToast = jest.fn().mockReturnValue("toast-id");

jest.mock("react-hot-toast", () => {
  const toastFn = Object.assign(jest.fn().mockReturnValue("toast-id"), {
    success: jest.fn().mockReturnValue("toast-id-1"),
    error: jest.fn().mockReturnValue("toast-id-2"),
    warning: jest.fn().mockReturnValue("toast-id-3"),
    info: jest.fn().mockReturnValue("toast-id-4"),
    promise: jest.fn().mockResolvedValue("toast-id-5"),
    loading: jest.fn().mockReturnValue("toast-id-6"),
    dismiss: jest.fn(),
  });
  return {
    toast: toastFn,
    default: toastFn,
  };
});

import Swal from "sweetalert2";
import { toast } from "react-hot-toast";

describe("NotificationService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // Toast Notifications
  // ============================================
  describe("Toast Notifications", () => {
    describe("success", () => {
      it("should call toast.success with message", () => {
        NotificationService.success("Operación exitosa");

        expect(toast.success).toHaveBeenCalledWith(
          "Operación exitosa",
          expect.objectContaining({
            duration: 3000,
          }),
        );
      });

      it("should use custom duration", () => {
        NotificationService.success("Test", 5000);

        expect(toast.success).toHaveBeenCalledWith(
          "Test",
          expect.objectContaining({
            duration: 5000,
          }),
        );
      });
    });

    describe("error", () => {
      it("should call toast.error with message", () => {
        NotificationService.error("Error ocurrido");

        expect(toast.error).toHaveBeenCalledWith(
          "Error ocurrido",
          expect.objectContaining({
            duration: 5000,
          }),
        );
      });

      it("should use custom duration", () => {
        NotificationService.error("Test", 10000);

        expect(toast.error).toHaveBeenCalledWith(
          "Test",
          expect.objectContaining({
            duration: 10000,
          }),
        );
      });
    });

    describe("warning", () => {
      it("should call toast with warning icon", () => {
        NotificationService.warning("Advertencia");

        expect(toast).toHaveBeenCalledWith(
          "Advertencia",
          expect.objectContaining({
            icon: "⚠️",
            duration: 4000,
          }),
        );
      });
    });

    describe("info", () => {
      it("should call toast with info icon", () => {
        NotificationService.info("Información");

        expect(toast).toHaveBeenCalledWith(
          "Información",
          expect.objectContaining({
            icon: "ℹ️",
            duration: 4000,
          }),
        );
      });
    });

    describe("promise", () => {
      it("should call toast.promise with messages", async () => {
        const promise = Promise.resolve({ data: "test" });
        const messages = {
          loading: "Cargando...",
          success: "Éxito",
          error: "Error",
        };

        await NotificationService.promise(promise, messages);

        expect(toast.promise).toHaveBeenCalledWith(promise, messages, expect.any(Object));
      });
    });

    describe("loading", () => {
      it("should call toast.loading with message", () => {
        NotificationService.loading("Procesando...");

        expect(toast.loading).toHaveBeenCalledWith(
          "Procesando...",
          expect.objectContaining({
            duration: Infinity,
          }),
        );
      });
    });

    describe("update", () => {
      it("should dismiss and show success toast", () => {
        NotificationService.update("toast-id", "Actualizado", "success");

        expect(toast.dismiss).toHaveBeenCalledWith("toast-id");
        expect(toast.success).toHaveBeenCalledWith("Actualizado", expect.any(Object));
      });

      it("should dismiss and show error toast", () => {
        NotificationService.update("toast-id", "Error", "error");

        expect(toast.dismiss).toHaveBeenCalledWith("toast-id");
        expect(toast.error).toHaveBeenCalledWith("Error", expect.any(Object));
      });

      it("should only dismiss for loading type", () => {
        NotificationService.update("toast-id", "Cargando", "loading");

        expect(toast.dismiss).toHaveBeenCalledWith("toast-id");
        expect(toast.success).not.toHaveBeenCalled();
        expect(toast.error).not.toHaveBeenCalled();
      });
    });

    describe("importProgress", () => {
      it("should show progress toast", () => {
        NotificationService.importProgress(50, 100, "Importando");

        expect(toast.loading).toHaveBeenCalledWith(
          "Importando: 50 de 100 (50%)",
          expect.objectContaining({
            duration: Infinity,
            icon: "📊",
          }),
        );
      });

      it("should calculate percentage correctly", () => {
        NotificationService.importProgress(1, 3, "Procesando");

        expect(toast.loading).toHaveBeenCalledWith(
          expect.stringContaining("33%"),
          expect.any(Object),
        );
      });
    });
  });

  // ============================================
  // SweetAlert2 Confirmations
  // ============================================
  describe("SweetAlert2 Confirmations", () => {
    describe("confirmDelete", () => {
      it("should call Swal.fire with delete config", async () => {
        (Swal.fire as jest.Mock).mockResolvedValue({ isConfirmed: true });

        const result = await NotificationService.confirmDelete("Juan Pérez");

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "¿Confirmar Eliminación?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
          }),
        );
        expect(result).toBe(true);
      });

      it("should return false when cancelled", async () => {
        (Swal.fire as jest.Mock).mockResolvedValue({ isConfirmed: false });

        const result = await NotificationService.confirmDelete("Test");

        expect(result).toBe(false);
      });

      it("should include item name in html", async () => {
        await NotificationService.confirmDelete("María López");

        const call = (Swal.fire as jest.Mock).mock.calls[0][0];
        expect(call.html).toContain("María López");
      });
    });

    describe("confirm", () => {
      it("should call Swal.fire with confirm config", async () => {
        (Swal.fire as jest.Mock).mockResolvedValue({ isConfirmed: true });

        const result = await NotificationService.confirm(
          "¿Está seguro?",
          "Esta acción no se puede deshacer",
        );

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "¿Está seguro?",
            showCancelButton: true,
          }),
        );
        expect(result).toBe(true);
      });

      it("should use custom options", async () => {
        await NotificationService.confirm("Test", "Message", {
          confirmText: "Aceptar",
          cancelText: "Rechazar",
          icon: "warning",
        });

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            confirmButtonText: "Aceptar",
            cancelButtonText: "Rechazar",
            icon: "warning",
          }),
        );
      });
    });

    describe("successDialog", () => {
      it("should call Swal.fire with success config", async () => {
        await NotificationService.successDialog("¡Éxito!", "Operación completada");

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            icon: "success",
            timer: 3000,
            timerProgressBar: true,
          }),
        );
      });

      it("should work without message", async () => {
        await NotificationService.successDialog("¡Éxito!");

        expect(Swal.fire).toHaveBeenCalled();
      });
    });

    describe("errorDialog", () => {
      it("should call Swal.fire with error config", async () => {
        await NotificationService.errorDialog("Error", "Algo salió mal");

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            icon: "error",
            confirmButtonText: "Entendido",
          }),
        );
      });
    });

    describe("warningDialog", () => {
      it("should call Swal.fire with warning config", async () => {
        await NotificationService.warningDialog("Advertencia", "Tenga cuidado");

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            icon: "warning",
            confirmButtonText: "Entendido",
          }),
        );
      });
    });

    describe("input", () => {
      it("should call Swal.fire with input config", async () => {
        (Swal.fire as jest.Mock).mockResolvedValue({
          isConfirmed: true,
          value: "Test input",
        });

        const result = await NotificationService.input(
          "Ingrese nombre",
          "Nombre:",
          "valor inicial",
        );

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            input: "text",
            inputLabel: "Nombre:",
            inputValue: "valor inicial",
          }),
        );
        expect(result).toBe("Test input");
      });

      it("should return null when cancelled", async () => {
        (Swal.fire as jest.Mock).mockResolvedValue({ isConfirmed: false });

        const result = await NotificationService.input("Test", "Label");

        expect(result).toBeNull();
      });

      it("should have inputValidator that returns error for empty value", async () => {
        (Swal.fire as jest.Mock).mockResolvedValue({ isConfirmed: false });

        await NotificationService.input("Test", "Label");

        const call = (Swal.fire as jest.Mock).mock.calls[0][0];
        expect(call.inputValidator).toBeDefined();

        // Test the validator function directly
        expect(call.inputValidator("")).toBe("Este campo es requerido");
        expect(call.inputValidator("value")).toBeNull();
      });
    });

    describe("select", () => {
      it("should call Swal.fire with select config", async () => {
        (Swal.fire as jest.Mock).mockResolvedValue({
          isConfirmed: true,
          value: "option1",
        });

        const options = [
          { value: "option1", label: "Opción 1" },
          { value: "option2", label: "Opción 2" },
        ];

        const result = await NotificationService.select(
          "Seleccione una opción",
          options,
          "option1",
        );

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            input: "select",
            inputValue: "option1",
          }),
        );
        expect(result).toBe("option1");
      });

      it("should return null when cancelled", async () => {
        (Swal.fire as jest.Mock).mockResolvedValue({ isConfirmed: false });

        const result = await NotificationService.select("Test", []);

        expect(result).toBeNull();
      });
    });

    describe("showLoading", () => {
      it("should call Swal.fire with loading config", async () => {
        await NotificationService.showLoading("Procesando", "Espere...");

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Procesando",
            allowOutsideClick: false,
            allowEscapeKey: false,
            showConfirmButton: false,
          }),
        );
      });

      it("should use default message", async () => {
        await NotificationService.showLoading("Cargando");

        const call = (Swal.fire as jest.Mock).mock.calls[0][0];
        expect(call.html).toBe("Procesando...");
      });

      it("should include didOpen callback for showLoading", async () => {
        await NotificationService.showLoading("Loading");

        const call = (Swal.fire as jest.Mock).mock.calls[0][0];
        expect(call.didOpen).toBeDefined();
        expect(typeof call.didOpen).toBe("function");
      });

      it("should call Swal.showLoading when didOpen is executed", async () => {
        await NotificationService.showLoading("Loading");

        const call = (Swal.fire as jest.Mock).mock.calls[0][0];

        // Execute the didOpen callback
        call.didOpen();

        expect(Swal.showLoading).toHaveBeenCalled();
      });
    });

    describe("closeLoading", () => {
      it("should call Swal.close", () => {
        NotificationService.closeLoading();

        expect(Swal.close).toHaveBeenCalled();
      });
    });

    describe("importReport", () => {
      it("should show report without errors", async () => {
        await NotificationService.importReport({
          creados: 10,
          actualizados: 5,
          errores: 0,
        });

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Importación Completada",
            icon: "success",
          }),
        );
      });

      it("should show report with errors", async () => {
        await NotificationService.importReport({
          creados: 5,
          actualizados: 2,
          errores: 3,
        });

        expect(Swal.fire).toHaveBeenCalledWith(
          expect.objectContaining({
            icon: "warning",
          }),
        );
      });

      it("should show error details when provided", async () => {
        await NotificationService.importReport({
          creados: 5,
          actualizados: 2,
          errores: 2,
          detalles: ["Error en fila 3", "Error en fila 7"],
        });

        const call = (Swal.fire as jest.Mock).mock.calls[0][0];
        expect(call.html).toContain("Error en fila 3");
        expect(call.html).toContain("Error en fila 7");
      });
    });
  });
});
