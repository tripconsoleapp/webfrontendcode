import { ModulePlaceholder } from "@/components/admin/module-placeholder";

export default function AdminSupportPage() {
  return (
    <ModulePlaceholder
      title="Support"
      permission="support.manage"
      plannedFeatures={["Create and assign support tickets", "Track investigation and resolution", "Keep the full conversation and action history"]}
      dependsOn="a support ticket model in the backend"
    />
  );
}
