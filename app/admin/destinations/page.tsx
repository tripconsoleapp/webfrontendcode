import { ModulePlaceholder } from "@/components/admin/module-placeholder";

export default function AdminDestinationsPage() {
  return (
    <ModulePlaceholder
      title="Destinations"
      permission="destinations.manage"
      plannedFeatures={["Create and edit destinations: name, description, coordinates, category, images", "Visiting information and restrictions", "Activate or deactivate a destination (no hard delete)"]}
      dependsOn="destination tables in the backend"
    />
  );
}
