export type IceNode = {
  id: string;
  name: string;
  traceImpact: number;
  behavior: "sentry" | "warden" | "mirror";
};

export const applyIceBehavior = (
  trace: number,
  ice: IceNode
): { trace: number; log: string } => {
  const nextTrace = Math.max(0, trace + ice.traceImpact);
  return {
    trace: nextTrace,
    log: `${ice.name} engaged (${ice.behavior}) :: trace +${ice.traceImpact}`,
  };
};
