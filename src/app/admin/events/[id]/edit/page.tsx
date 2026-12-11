import { EventEditorPage } from "@/features/admin/events/components/event-editor-page";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <EventEditorPage id={(await params).id} />;
}
