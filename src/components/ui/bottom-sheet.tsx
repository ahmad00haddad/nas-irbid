import { lazy, Suspense, useEffect, useState } from "react";
import type { BottomSheetProps } from "./bottom-sheet-panel";

const load = () => import("./bottom-sheet-panel");
const Panel = lazy(load);

/** استدعها عند بداية اللمس حتى تكون اللوحة جاهزة عند النقر. */
export const preloadBottomSheet = () => void load().catch(() => {});

/** اللوحة ومكتبتها لا تُحمّل إلا عند أول فتح. */
export function BottomSheet(props: BottomSheetProps) {
  const [used, setUsed] = useState(false);
  useEffect(() => {
    if (props.open) setUsed(true);
  }, [props.open]);
  if (!used) return null;
  return (
    <Suspense fallback={null}>
      <Panel {...props} />
    </Suspense>
  );
}
