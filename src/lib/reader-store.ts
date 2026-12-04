import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type ReaderTheme = "sepia" | "light" | "mint" | "dark" | "oled";
export type ReaderFont = "serif" | "literary" | "sans" | "mono";
export type ReaderWidth = "narrow" | "medium" | "wide";

export type ReaderSettings = {
  theme: ReaderTheme;
  fontFamily: ReaderFont;
  fontSize: number;
  lineHeight: number;
  maxWidth: ReaderWidth;
  textAlign: "justify" | "left";
};

const READER_SETTINGS_KEY = "metruyencac_reader_settings_v1";
const BOOKMARKS_LOCAL_KEY = "metruyencac_bookmarks_v1";
const HISTORY_LOCAL_KEY = "metruyencac_history_v1";

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  theme: "sepia",
  fontFamily: "serif",
  fontSize: 20,
  lineHeight: 1.9,
  maxWidth: "medium",
  textAlign: "justify",
};

export function useReaderSettings() {
  const [settings, setSettingsState] = useState<ReaderSettings>(() => {
    if (typeof window === "undefined") return DEFAULT_READER_SETTINGS;
    try {
      const raw = localStorage.getItem(READER_SETTINGS_KEY);
      if (raw) return { ...DEFAULT_READER_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_READER_SETTINGS;
  });

  const updateSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setSettingsState((prev) => {
      const next = { ...prev, ...patch };
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(READER_SETTINGS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, []);

  return { settings, updateSettings };
}

export type ReadingHistoryEntry = {
  novelId: string;
  novelTitle: string;
  coverUrl: string;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  scrollPercent: number;
  updatedAt: string;
};

function readLocalBookmarks(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BOOKMARKS_LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalBookmarks(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(BOOKMARKS_LOCAL_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore
  }
}

export function useBookmarks(userId: string | null | undefined) {
  const [bookmarkIds, setBookmarkIds] = useState<string[]>(() => readLocalBookmarks());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setBookmarkIds(readLocalBookmarks());
      return;
    }
    let active = true;
    setLoading(true);
    supabase
      .from("bookmarks")
      .select("novel_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) {
          const remoteIds = data.map((r) => r.novel_id);
          setBookmarkIds(remoteIds);
          writeLocalBookmarks(remoteIds);
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const toggleBookmark = useCallback(
    async (novelId: string): Promise<boolean> => {
      const exists = bookmarkIds.includes(novelId);
      const next = exists
        ? bookmarkIds.filter((id) => id !== novelId)
        : [novelId, ...bookmarkIds];
      setBookmarkIds(next);
      writeLocalBookmarks(next);

      if (userId) {
        if (exists) {
          await supabase
            .from("bookmarks")
            .delete()
            .eq("user_id", userId)
            .eq("novel_id", novelId);
        } else {
          await supabase
            .from("bookmarks")
            .upsert({ user_id: userId, novel_id: novelId }, { onConflict: "user_id,novel_id" });
        }
      }
      return !exists;
    },
    [bookmarkIds, userId],
  );

  return {
    bookmarkIds,
    loading,
    isBookmarked: (novelId: string) => bookmarkIds.includes(novelId),
    toggleBookmark,
  };
}

export function readLocalHistory(): ReadingHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalHistory(entries: ReadingHistoryEntry[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HISTORY_LOCAL_KEY, JSON.stringify(entries.slice(0, 50)));
  } catch {
    // ignore
  }
}

export async function recordReadingProgress(
  entry: Omit<ReadingHistoryEntry, "updatedAt">,
  userId?: string | null,
): Promise<void> {
  const now = new Date().toISOString();
  const current = readLocalHistory().filter((item) => item.novelId !== entry.novelId);
  const next: ReadingHistoryEntry[] = [{ ...entry, updatedAt: now }, ...current];
  writeLocalHistory(next);

  if (userId) {
    try {
      await supabase.from("reading_history").upsert(
        {
          user_id: userId,
          novel_id: entry.novelId,
          chapter_id: entry.chapterId,
          chapter_number: entry.chapterNumber,
          scroll_percent: Math.min(100, Math.max(0, Math.round(entry.scrollPercent))),
          updated_at: now,
        },
        { onConflict: "user_id,novel_id" },
      );
    } catch {
      // ignore remote sync error
    }
  }
}

export function useReadingHistory(userId?: string | null) {
  const [history, setHistory] = useState<ReadingHistoryEntry[]>(() => readLocalHistory());

  useEffect(() => {
    setHistory(readLocalHistory());
    if (!userId) return;

    let active = true;
    supabase
      .from("reading_history")
      .select(
        "novel_id, chapter_id, chapter_number, scroll_percent, updated_at, novels(title, cover_url), chapters(title)",
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(30)
      .then(({ data, error }) => {
        if (!active || error || !data || data.length === 0) return;
        const mapped: ReadingHistoryEntry[] = data.map((row: any) => ({
          novelId: row.novel_id,
          novelTitle: row.novels?.title ?? "Truyện đã lưu",
          coverUrl: row.novels?.cover_url ?? "",
          chapterId: row.chapter_id,
          chapterNumber: row.chapter_number ?? 1,
          chapterTitle: row.chapters?.title ?? `Chương ${row.chapter_number ?? 1}`,
          scrollPercent: row.scroll_percent ?? 0,
          updatedAt: row.updated_at,
        }));
        setHistory(mapped);
        writeLocalHistory(mapped);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const removeHistoryItem = useCallback(
    async (novelId: string) => {
      const next = history.filter((h) => h.novelId !== novelId);
      setHistory(next);
      writeLocalHistory(next);
      if (userId) {
        await supabase
          .from("reading_history")
          .delete()
          .eq("user_id", userId)
          .eq("novel_id", novelId);
      }
    },
    [history, userId],
  );

  return {
    history,
    getNovelProgress: (novelId: string) => history.find((h) => h.novelId === novelId) ?? null,
    removeHistoryItem,
  };
}
