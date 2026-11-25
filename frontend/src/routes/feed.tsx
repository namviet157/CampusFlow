import { createFileRoute } from "@tanstack/react-router";
import { Feed } from "@/features/campus/information";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/feed")({
  head: () => metadata("Bảng tin đại học"),
  component: Feed,
});
