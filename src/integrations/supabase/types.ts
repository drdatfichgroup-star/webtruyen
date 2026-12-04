export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          bio: string;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          bio?: string;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          bio?: string;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role: Database["public"]["Enums"]["app_role"];
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: Database["public"]["Enums"]["app_role"];
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          created_at?: string;
        };
        Relationships: [];
      };
      contributor_applications: {
        Row: {
          id: string;
          user_id: string;
          pen_name: string;
          reason: string;
          sample_link: string | null;
          status: string;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          pen_name: string;
          reason: string;
          sample_link?: string | null;
          status?: string;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          pen_name?: string;
          reason?: string;
          sample_link?: string | null;
          status?: string;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      novels: {
        Row: {
          id: string;
          title: string;
          slug: string;
          author: string;
          translator: string;
          synopsis: string;
          cover_url: string;
          genres: string[];
          tags: string[];
          status: string;
          featured: boolean;
          views: number;
          chapter_count: number;
          word_count: number;
          latest_chapter_at: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug?: string;
          author?: string;
          translator?: string;
          synopsis?: string;
          cover_url?: string;
          genres?: string[];
          tags?: string[];
          status?: string;
          featured?: boolean;
          views?: number;
          chapter_count?: number;
          word_count?: number;
          latest_chapter_at?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          author?: string;
          translator?: string;
          synopsis?: string;
          cover_url?: string;
          genres?: string[];
          tags?: string[];
          status?: string;
          featured?: boolean;
          views?: number;
          chapter_count?: number;
          word_count?: number;
          latest_chapter_at?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      chapters: {
        Row: {
          id: string;
          novel_id: string;
          chapter_number: number;
          volume_title: string;
          title: string;
          content: string;
          word_count: number;
          views: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          novel_id: string;
          chapter_number?: number;
          volume_title?: string;
          title: string;
          content?: string;
          word_count?: number;
          views?: number;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          novel_id?: string;
          chapter_number?: number;
          volume_title?: string;
          title?: string;
          content?: string;
          word_count?: number;
          views?: number;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chapters_novel_id_fkey";
            columns: ["novel_id"];
            isOneToOne: false;
            referencedRelation: "novels";
            referencedColumns: ["id"];
          },
        ];
      };
      bookmarks: {
        Row: {
          id: string;
          user_id: string;
          novel_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          novel_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          novel_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookmarks_novel_id_fkey";
            columns: ["novel_id"];
            isOneToOne: false;
            referencedRelation: "novels";
            referencedColumns: ["id"];
          },
        ];
      };
      reading_history: {
        Row: {
          id: string;
          user_id: string;
          novel_id: string;
          chapter_id: string;
          chapter_number: number;
          scroll_percent: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          novel_id: string;
          chapter_id: string;
          chapter_number?: number;
          scroll_percent?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          novel_id?: string;
          chapter_id?: string;
          chapter_number?: number;
          scroll_percent?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reading_history_novel_id_fkey";
            columns: ["novel_id"];
            isOneToOne: false;
            referencedRelation: "novels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reading_history_chapter_id_fkey";
            columns: ["chapter_id"];
            isOneToOne: false;
            referencedRelation: "chapters";
            referencedColumns: ["id"];
          },
        ];
      };
      comments: {
        Row: {
          id: string;
          user_id: string;
          novel_id: string;
          chapter_id: string | null;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          novel_id: string;
          chapter_id?: string | null;
          content: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          novel_id?: string;
          chapter_id?: string | null;
          content?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      ratings: {
        Row: {
          id: string;
          user_id: string;
          novel_id: string;
          score: number;
          review: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          novel_id: string;
          score: number;
          review?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          novel_id?: string;
          score?: number;
          review?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_my_email: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      get_profile_emails: {
        Args: { _ids: string[] };
        Returns: { id: string; email: string }[];
      };
      increment_chapter_view: {
        Args: { _chapter_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      app_role: "admin" | "contributor" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
