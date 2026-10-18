import { ContentSkeleton } from "@/components/app/skeletons";

/* Wraps every /app page in its own Suspense boundary, so a page that is still
   loading only blanks the content column, never the sidebar or header. */
export default function Loading() {
  return <ContentSkeleton />;
}
