import { StudentShell } from "@/components/StudentShell/StudentShell";
import { StudentSkeleton } from "@/components/StudentSkeleton/StudentSkeleton";

export default function Loading() {
  return (
    <StudentShell activeTab="ruokavuorot">
      <StudentSkeleton variant="ruokavuorot" />
    </StudentShell>
  );
}
