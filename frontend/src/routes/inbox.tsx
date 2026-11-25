import { createFileRoute } from "@tanstack/react-router";
import { Inbox } from "@/features/campus/information";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/inbox")({
  head: () => metadata("Hộp thư thông minh"),
  component: Inbox,
});
