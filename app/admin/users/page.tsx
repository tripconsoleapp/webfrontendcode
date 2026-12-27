import { ModulePlaceholder } from "@/components/admin/module-placeholder";

export default function AdminUsersPage() {
  return (
    <ModulePlaceholder
      title="Users"
      permission="users.view"
      plannedFeatures={["Search Organizer, Operator and Coordinator accounts", "View account status and trip, booking and support history", "Activate, deactivate or restrict an account with a recorded reason"]}
      dependsOn="user account APIs in the backend"
    />
  );
}
