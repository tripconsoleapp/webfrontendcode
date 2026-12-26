import { ModulePlaceholder } from "@/components/admin/module-placeholder";

export default function AdminFinancePage() {
  return (
    <ModulePlaceholder
      title="Finance"
      permission="finance.view"
      plannedFeatures={["Successful and failed payments, refunds, commission and settlements as separate figures", "Refunds above a set amount need a second admin to approve", "Invoices and Operator / Coordinator payouts"]}
      dependsOn="the payment gateway and verified transaction records"
    />
  );
}
