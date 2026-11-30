import { useAppStore } from "@/stores/appStore";
import { useGameStore } from "@/stores/gameStore";
import { PRE_TEST } from "@/data/assessment";
import { FIRST_MISSION_ID } from "@/data/missionDefinitions";
import { AssessmentForm } from "./AssessmentForm";

/** Pre-test screen: runs before the first mission. */
export function PreTest() {
  const navigate = useAppStore((state) => state.navigate);
  const selectMission = useAppStore((state) => state.selectMission);
  const startMission = useGameStore((state) => state.startMission);

  return (
    <AssessmentForm
      definition={PRE_TEST}
      continueLabel="Mulai Misi 01"
      onContinue={() => {
        selectMission(FIRST_MISSION_ID);
        startMission(FIRST_MISSION_ID);
        navigate("game-prototype");
      }}
      onCancel={() => navigate("mission-select")}
      cancelLabel="Kembali ke Pilih Misi"
    />
  );
}