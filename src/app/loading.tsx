import { StudentShell } from "@/components/StudentShell";
import { StudentSkeleton } from "@/components/StudentSkeleton";

export default function Loading() {
  return (
    <StudentShell activeTab="calendar">
      <StudentSkeleton variant="calendar" />
    </StudentShell>
  );
}
