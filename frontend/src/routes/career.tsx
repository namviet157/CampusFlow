import { createFileRoute } from "@tanstack/react-router";
import { Career } from "@/features/campus/planning";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/career")({
  head: () => metadata("Cơ hội nghề nghiệp"),
  component: Career,
});
