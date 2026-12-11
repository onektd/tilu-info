import { StudentShell } from "@/components/StudentShell/StudentShell";
import { StudentSkeleton } from "@/components/StudentSkeleton/StudentSkeleton";

export default function Loading() {
  return (
    <StudentShell activeTab="calendar">
      <StudentSkeleton variant="calendar" />
    </StudentShell>
  );
}
