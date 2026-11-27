import { createFileRoute } from "@tanstack/react-router";
import { Inbox } from "@/features/campus/information";
import { TodayInbox } from "@/features/focus/pages";
import { isLiveMode } from "@/lib/api/config";
import { metadata } from "@/features/campus/model";
export const Route = createFileRoute("/inbox")({
  head: () => metadata("Hộp thư thông minh"),
  validateSearch: (search: Record<string, unknown>): { demoItem?: number } =>
    typeof search["demoItem"] === "number" ? { demoItem: search["demoItem"] } : {},
  component: isLiveMode ? TodayInbox : DemoInbox,
});

function DemoInbox() {
  const { demoItem } = Route.useSearch();
  return <Inbox key={demoItem} {...(demoItem !== undefined ? { initialItem: demoItem } : {})} />;
}
