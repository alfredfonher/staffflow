"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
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
import {
  FileDown,
  Users,
  FileText,
  Briefcase,
  Clock,
  Loader2,
  Filter,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { profesoresService } from "@/services/profesores.service";
import { contratosService } from "@/services/contratos.service";
import { prorrogasService } from "@/services/prorrogas.service";
import { pasaportesService } from "@/services/pasaportes.service";
import { nomencladoresService } from "@/services/nomencladores.service";

interface Pais {
  id: string;
  nombre: string;
}

interface ReportFilter {
  fechaDesde?: string;
  fechaHasta?: string;
  paisId?: string;
  estado?: string;
}

export default function ReportesPage() {
  const [isLoading, setIsLoading] = useState<Record<string, boolean>>({});
  const [paises, setPaises] = useState<Pais[]>([]);
  const [filters, setFilters] = useState<ReportFilter>({});

  useEffect(() => {
    loadPaises();
  }, []);

  const loadPaises = async () => {
    try {
      const data = await nomencladoresService.getPaises();
      setPaises(data);
    } catch (error) {
      toast.error("Error al cargar países");
    }
  };

  const handleExport = async (
    type: string,
    exportFn: () => Promise<Blob>,
    filename: string,
  ) => {
    try {
      setIsLoading((prev) => ({ ...prev, [type]: true }));

      const blob = await exportFn();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Reporte descargado exitosamente");
    } catch (error) {
      toast.error("Error al generar el reporte");
      console.error(error);
    } finally {
      setIsLoading((prev) => ({ ...prev, [type]: false }));
    }
  };

  const reportes = [
    {
      id: "profesores",
      title: "Staff Directory Records",
      description:
        "Complete list of staff profiles with personal, professional, and contact data",
      icon: Users,
      action: () =>
        handleExport(
          "profesores",
          () =>
            profesoresService.generarReportePdf({
              estadoPotencial: filters.estado as
                | "ACTIVO"
                | "EN_PROCESO"
                | "CONTRATADO"
                | "BAJA"
                | "SUSPENDIDO"
                | undefined,
            }),
          `reporte-profesores-${new Date().toISOString().split("T")[0]}.pdf`,
        ),
      filterFields: ["estado"],
    },
    {
      id: "pasaportes",
      title: "Passports and Visas",
      description: "Passport report with expiration dates and status",
      icon: FileText,
      action: () =>
        handleExport(
          "pasaportes",
          () =>
            pasaportesService.generarReportePdf({
              estado: filters.estado as "vencidos" | "proximos" | "vigentes",
            }),
          `reporte-pasaportes-${new Date().toISOString().split("T")[0]}.pdf`,
        ),
      filterFields: ["estado"],
    },
    {
      id: "contratos",
      title: "Contracts",
      description: "Contract list with country, dates, and status details",
      icon: Briefcase,
      action: () =>
        handleExport(
          "contratos",
          () =>
            contratosService.generarReportePdf({
              paisId: filters.paisId,
              estado: filters.estado as
                | "ACTIVO"
                | "PRORROGADO"
                | "CERRADO"
                | "CANCELADO"
                | undefined,
            }),
          `reporte-contratos-${new Date().toISOString().split("T")[0]}.pdf`,
        ),
      filterFields: ["pais", "estado"],
    },
    {
      id: "prorrogas",
      title: "Extensions",
      description: "Complete extension history by contract",
      icon: Clock,
      action: () =>
        handleExport(
          "prorrogas",
          () => prorrogasService.generarReportePdf(),
          `reporte-prorrogas-${new Date().toISOString().split("T")[0]}.pdf`,
        ),
      filterFields: [],
    },
  ];

  const renderFilter = (field: string, reportId: string) => {
    const showFilter = reportes
      .find((r) => r.id === reportId)
      ?.filterFields?.includes(field);
    if (!showFilter) return null;

    switch (field) {
      case "pais":
        return (
          <div className="space-y-2" key={`${reportId}-pais`}>
            <Label className="text-xs">Country</Label>
            <Select
              value={filters.paisId || "all"}
              onValueChange={(value) =>
                setFilters((prev) => ({
                  ...prev,
                  paisId: value === "all" ? undefined : value,
                }))
              }
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="All countries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All countries</SelectItem>
                {paises.map((pais) => (
                  <SelectItem key={pais.id} value={pais.id}>
                    {pais.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );

      case "estado":
        const options =
          reportId === "pasaportes"
            ? [
                  { value: "all", label: "All" },
                  { value: "vigentes", label: "Valid" },
                  { value: "proximos", label: "Expiring soon (30 days)" },
                  { value: "vencidos", label: "Expired" },
              ]
            : reportId === "contratos"
              ? [
                  { value: "all", label: "All" },
                  { value: "ACTIVO", label: "Active" },
                  { value: "PRORROGADO", label: "Extended" },
                  { value: "CERRADO", label: "Closed" },
                  { value: "CANCELADO", label: "Canceled" },
                ]
              : [
                  { value: "all", label: "All" },
                  { value: "ACTIVO", label: "Active" },
                  { value: "EN_PROCESO", label: "In Progress" },
                  { value: "CONTRATADO", label: "Contracted" },
                  { value: "BAJA", label: "Inactive" },
                  { value: "SUSPENDIDO", label: "Suspended" },
                ];

        return (
          <div className="space-y-2" key={`${reportId}-estado`}>
            <Label className="text-xs">Status</Label>
            <Select
              value={filters.estado || "all"}
              onValueChange={(value) =>
                setFilters((prev) => ({
                  ...prev,
                  estado: value === "all" ? undefined : value,
                }))
              }
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                {options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Reports</h2>
        <p className="text-muted-foreground">
          Generate PDF reports for the main demo workflows
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reportes.map((reporte) => {
          const Icon = reporte.icon;
          const loading = isLoading[reporte.id];

          return (
            <Card key={reporte.id} className="flex flex-col">
              <CardHeader className="flex flex-row items-start gap-4 pb-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-100 to-blue-200">
                  <Icon className="h-6 w-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg">{reporte.title}</CardTitle>
                  <CardDescription className="text-sm mt-1">
                    {reporte.description}
                  </CardDescription>
                </div>
              </CardHeader>

              {reporte.filterFields.length > 0 && (
                <CardContent className="pb-2 pt-0">
                  <div className="flex items-center gap-2 mb-3">
                    <Filter className="h-3 w-3 text-slate-400" />
                    <span className="text-xs text-slate-500 font-medium">
                      Filters
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {renderFilter("pais", reporte.id)}
                    {renderFilter("estado", reporte.id)}
                  </div>
                </CardContent>
              )}

              <CardContent className="pt-0 mt-auto">
                <Button
                  onClick={reporte.action}
                  variant="outline"
                  className="w-full border-red-200 hover:bg-red-50 hover:text-red-600"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                       Generating...
                    </>
                  ) : (
                    <>
                      <FileText className="mr-2 h-4 w-4 text-red-500" />
                       Download PDF
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="bg-slate-50/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-500" />
            About These Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 text-sm text-slate-600">
            <p>
              <strong>Staff:</strong> Exports the personal, contact, location,
              and current status data for staff records.
            </p>
            <p>
              <strong>Passports:</strong> Generates a full report of registered
              passports, including issue and expiration dates, archive number,
              and associated visa count.
            </p>
            <p>
              <strong>Contracts:</strong> Exports contract records with staff,
              destination country, active dates, role, and salary information.
            </p>
            <p>
              <strong>Extensions:</strong> Generates a detailed history of all
              contract extensions, including reason and extension dates.
            </p>
            <div className="pt-2 border-t border-slate-200">
              <p className="text-xs text-slate-500">
                Reports are downloaded as PDF files and can be opened in Adobe
                Acrobat Reader, web browsers, or other compatible apps.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
