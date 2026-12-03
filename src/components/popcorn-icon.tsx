import { OnigiriMark } from "@/components/onigiri-mark";
import { cn } from "@/lib/utils";
export type PopcornFill = "empty" | "half" | "full";
export function PopcornIcon({ fill = "empty", className }: { fill?: PopcornFill; className?: string }) {
  return <OnigiriMark fill={fill} className={cn("h-5 w-5", className)} />;
}
export { PopcornIcon as OnigiriIcon };
