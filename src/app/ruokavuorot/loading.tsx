import { StudentShell } from "@/components/StudentShell";
import { StudentSkeleton } from "@/components/StudentSkeleton";

export default function Loading() {
  return (
    <StudentShell activeTab="ruokavuorot">
      <StudentSkeleton variant="ruokavuorot" />
    </StudentShell>
  );
}
