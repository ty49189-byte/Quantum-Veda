"use client";

import { useSearchParams } from "next/navigation";
import { MediaArchive } from "./media-archive";
import { MediaEntry } from "@/lib/site-data";

export function MediaArchiveClient({ allMedia }: { allMedia: MediaEntry[] }) {
  const searchParams = useSearchParams();
  const typeFilter = searchParams.get("type") || "All";
  const topicFilter = searchParams.get("topic") || "All";

  // Sort descending by date
  const sortedMedia = [...allMedia].sort(
    (a, b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime()
  );

  // Latest publication feature
  const latestPublication = sortedMedia.find(
    (m) => m.mediaType === "Publication" || m.mediaType === "Article"
  );

  const filteredMedia = sortedMedia.filter((m) => {
    const matchesType = typeFilter === "All" || m.mediaType === typeFilter;
    const matchesTopic = topicFilter === "All" || m.topic === topicFilter;
    return matchesType && matchesTopic && m.id !== latestPublication?.id;
  });

  const types = ["All", ...Array.from(new Set(allMedia.map((m) => m.mediaType)))];
  const topics = ["All", ...Array.from(new Set(allMedia.map((m) => m.topic)))];

  return (
    <MediaArchive
      media={filteredMedia}
      latest={latestPublication || null}
      types={types}
      topics={topics}
      activeType={typeFilter}
      activeTopic={topicFilter}
    />
  );
}
