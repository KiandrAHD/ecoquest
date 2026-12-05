import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/Card";
import { SecondaryButton } from "@/components/ui/SecondaryButton";
import type { District } from "@/data/districts";
import type { MissionSummary } from "@/data/missions";
import type { MissionStatus } from "@/types";

interface DistrictMissionCardProps {
  district: District;
  mission: MissionSummary;
  status: MissionStatus;
  onOpen: (district: District) => void;
}

export function DistrictMissionCard({ district, mission, status, onOpen }: DistrictMissionCardProps) {
  return (
    <Card interactive className="overflow-hidden" onClick={() => onOpen(district)}>
      <div className="h-2" style={{ backgroundColor: mission.accent }} />
      <CardContent>
        <div className="flex items-center justify-between gap-2">
          <p className="font-body text-sm font-bold text-muted">BAB 0{mission.number} · {district.name}</p>
          <Badge status={status} />
        </div>
        <CardTitle className="mt-3">{mission.titleIndonesia}</CardTitle>
        <p className="font-body font-semibold" style={{ color: mission.accent }}>{mission.title}</p>
        <CardDescription>{mission.summary}</CardDescription>
        <SecondaryButton variant="outline" className="mt-5 w-full" onClick={() => onOpen(district)}>
          Buka distrik <span aria-hidden="true">→</span>
        </SecondaryButton>
      </CardContent>
    </Card>
  );
}
