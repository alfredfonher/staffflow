"use client";

import {
  BookOpen,
  Briefcase,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Shield,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const sections = [
  {
    title: "Overview",
    icon: BookOpen,
    body:
      "StaffFlow is a public portfolio demo focused on staff records, travel documents, contracts, and reporting. This snapshot is intentionally smaller than the original private product.",
  },
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    body:
      "Use the dashboard to review high-level counts, renewal alerts, and quick links into the main operational areas.",
  },
  {
    title: "Staff Directory",
    icon: Users,
    body:
      "The staff directory is the master record for people managed by the demo. You can browse profiles, review details, and create or update records manually.",
  },
  {
    title: "Travel Documents",
    icon: FileText,
    body:
      "Passport and visa workflows remain available for individual record management, expiration tracking, and document generation.",
  },
  {
    title: "Contracts",
    icon: Briefcase,
    body:
      "Contracts and extensions stay in scope for the demo so reviewers can follow the operational lifecycle beyond profile management.",
  },
  {
    title: "Access Roles",
    icon: Shield,
    body:
      "ADMIN users have full access, OPERADOR users handle day-to-day operations, and CONSULTA users can review information without editing it.",
  },
];

export default function AyudaPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <HelpCircle className="h-6 w-6 text-blue-600" />
          Help Center
        </h2>
        <p className="text-muted-foreground">
          Quick orientation for the StaffFlow public demo
        </p>
      </div>

      <Card className="glass-card border-blue-100">
        <CardContent className="pt-6 text-sm text-muted-foreground">
          Removed from this demo: bulk document imports, staff potential tracking, and the related deactivation workflow.
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => {
          const Icon = section.icon;

          return (
            <Card key={section.title} className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Icon className="h-5 w-5 text-blue-600" />
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {section.body}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
