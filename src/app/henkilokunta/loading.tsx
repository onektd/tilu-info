import { StudentShell } from "@/components/StudentShell";
import { StudentSkeleton } from "@/components/StudentSkeleton";

export default function Loading() {
  return (
    <StudentShell activeTab="staff">
      <StudentSkeleton variant="staff" />
    </StudentShell>
  );
}
