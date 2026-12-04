-- ====================================================================
-- MÊ TRUYỆN CÁC — FULL DATABASE SCHEMA (WEB TRUYỆN CHỮ)
-- Project: https://supabase.com/dashboard/project/vmyrmzuiaavoyjtlzuae/sql
-- Chạy toàn bộ file này trong SQL Editor của Supabase mới
-- ====================================================================

-- 1. EXTENSIONS, SCHEMAS & ENUMS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('admin', 'contributor', 'user');
  END IF;
END $$;

-- 2. HELPER TRIGGER FUNCTION: updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 3. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  avatar_url text,
  bio text NOT NULL DEFAULT '',
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Bảo vệ cột email: chỉ cho phép đọc các cột công khai qua Data API
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, display_name, avatar_url, bio, created_at, updated_at) ON public.profiles TO anon, authenticated;
GRANT INSERT (id, display_name, avatar_url, bio) ON public.profiles TO authenticated;
GRANT UPDATE (display_name, avatar_url, bio, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public"
  ON public.profiles FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. USER ROLES TABLE & PRIVATE ROLE CHECKER
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Hàm kiểm tra quyền của chính user đang đăng nhập (nằm trong schema private không lộ qua REST API)
CREATE OR REPLACE FUNCTION private.has_role(_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = (SELECT auth.uid())
      AND role = _role
  );
$$;

REVOKE ALL ON FUNCTION private.has_role(public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_role(public.app_role) TO anon, authenticated, service_role;

GRANT SELECT ON public.user_roles TO anon, authenticated;
GRANT INSERT, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

DROP POLICY IF EXISTS "user_roles_select_all" ON public.user_roles;
CREATE POLICY "user_roles_select_all"
  ON public.user_roles FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "user_roles_admin_insert" ON public.user_roles;
CREATE POLICY "user_roles_admin_insert"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK ((select private.has_role('admin'::public.app_role)));

DROP POLICY IF EXISTS "user_roles_admin_delete" ON public.user_roles;
CREATE POLICY "user_roles_admin_delete"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING ((select private.has_role('admin'::public.app_role)));

-- Safe RPC: Đọc email của chính mình
CREATE OR REPLACE FUNCTION public.get_my_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT email FROM public.profiles WHERE id = (SELECT auth.uid());
$$;

REVOKE ALL ON FUNCTION public.get_my_email() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_email() TO authenticated, service_role;

-- Safe RPC: Admin đọc danh sách email thành viên
CREATE OR REPLACE FUNCTION public.get_profile_emails(_ids uuid[])
RETURNS TABLE (id uuid, email text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL OR NOT private.has_role('admin'::public.app_role) THEN
    RAISE EXCEPTION 'Bạn không có quyền truy cập danh sách email';
  END IF;
  RETURN QUERY
    SELECT p.id, p.email
    FROM public.profiles p
    WHERE p.id = ANY(_ids);
END;
$$;

REVOKE ALL ON FUNCTION public.get_profile_emails(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_profile_emails(uuid[]) TO authenticated, service_role;

-- Trigger: Tự động tạo profile & cấp quyền Admin + Tác giả cho tài khoản đầu tiên đăng ký
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _is_first boolean;
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url, email)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      split_part(COALESCE(NEW.email, 'ộc giả'), '@', 1)
    ),
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.email
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;

  SELECT NOT EXISTS (
    SELECT 1 FROM public.user_roles WHERE role = 'admin'::public.app_role
  ) INTO _is_first;

  IF _is_first THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES
      (NEW.id, 'admin'::public.app_role),
      (NEW.id, 'contributor'::public.app_role)
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'user'::public.app_role)
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. CONTRIBUTOR APPLICATIONS (ĐƠN ĐĂNG KÝ TÁC GIẢ / DỊCH GIẢ)
CREATE TABLE IF NOT EXISTS public.contributor_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  pen_name text NOT NULL,
  reason text NOT NULL,
  sample_link text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contributor_apps_status ON public.contributor_applications(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contributor_apps_reviewed_by ON public.contributor_applications(reviewed_by);
ALTER TABLE public.contributor_applications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.contributor_applications TO authenticated;
GRANT ALL ON public.contributor_applications TO service_role;

DROP POLICY IF EXISTS "apps_select_own_or_admin" ON public.contributor_applications;
CREATE POLICY "apps_select_own_or_admin"
  ON public.contributor_applications FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR (select private.has_role('admin'::public.app_role))
  );

DROP POLICY IF EXISTS "apps_insert_own" ON public.contributor_applications;
CREATE POLICY "apps_insert_own"
  ON public.contributor_applications FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND status = 'pending');

DROP POLICY IF EXISTS "apps_update_own_pending" ON public.contributor_applications;
CREATE POLICY "apps_update_own_pending"
  ON public.contributor_applications FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id AND status = 'pending')
  WITH CHECK ((select auth.uid()) = user_id AND status = 'pending');

DROP POLICY IF EXISTS "apps_update_admin" ON public.contributor_applications;
CREATE POLICY "apps_update_admin"
  ON public.contributor_applications FOR UPDATE
  TO authenticated
  USING ((select private.has_role('admin'::public.app_role)))
  WITH CHECK ((select private.has_role('admin'::public.app_role)));

CREATE OR REPLACE FUNCTION public.handle_application_approved()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.user_id, 'contributor'::public.app_role)
    ON CONFLICT DO NOTHING;
    NEW.reviewed_at := now();
  ELSIF NEW.status = 'rejected' AND (OLD.status IS DISTINCT FROM 'rejected') THEN
    NEW.reviewed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_application_status_change ON public.contributor_applications;
CREATE TRIGGER on_application_status_change
  BEFORE UPDATE ON public.contributor_applications
  FOR EACH ROW EXECUTE FUNCTION public.handle_application_approved();

-- 6. NOVELS TABLE (TRUYỆN CHỮ)
CREATE TABLE IF NOT EXISTS public.novels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL DEFAULT '',
  author text NOT NULL DEFAULT 'Khuyết Danh',
  translator text NOT NULL DEFAULT '',
  synopsis text NOT NULL DEFAULT '',
  cover_url text NOT NULL DEFAULT '',
  genres text[] NOT NULL DEFAULT '{}',
  tags text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'ongoing' CHECK (status IN ('ongoing', 'completed', 'paused')),
  featured boolean NOT NULL DEFAULT false,
  views bigint NOT NULL DEFAULT 0,
  chapter_count integer NOT NULL DEFAULT 0,
  word_count integer NOT NULL DEFAULT 0,
  latest_chapter_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_novels_latest ON public.novels(latest_chapter_at DESC);
CREATE INDEX IF NOT EXISTS idx_novels_views ON public.novels(views DESC);
CREATE INDEX IF NOT EXISTS idx_novels_status ON public.novels(status);
CREATE INDEX IF NOT EXISTS idx_novels_featured ON public.novels(featured) WHERE featured = true;
CREATE INDEX IF NOT EXISTS idx_novels_created_by ON public.novels(created_by);
CREATE INDEX IF NOT EXISTS idx_novels_genres_gin ON public.novels USING GIN (genres);

ALTER TABLE public.novels ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.novels TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.novels TO authenticated;
GRANT ALL ON public.novels TO service_role;

DROP POLICY IF EXISTS "novels_select_public" ON public.novels;
CREATE POLICY "novels_select_public"
  ON public.novels FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "novels_insert_contributor" ON public.novels;
CREATE POLICY "novels_insert_contributor"
  ON public.novels FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = created_by
    AND (
      (select private.has_role('contributor'::public.app_role))
      OR (select private.has_role('admin'::public.app_role))
    )
  );

DROP POLICY IF EXISTS "novels_update_owner_or_admin" ON public.novels;
CREATE POLICY "novels_update_owner_or_admin"
  ON public.novels FOR UPDATE
  TO authenticated
  USING (
    (select auth.uid()) = created_by
    OR (select private.has_role('admin'::public.app_role))
  )
  WITH CHECK (
    (select auth.uid()) = created_by
    OR (select private.has_role('admin'::public.app_role))
  );

DROP POLICY IF EXISTS "novels_delete_owner_or_admin" ON public.novels;
CREATE POLICY "novels_delete_owner_or_admin"
  ON public.novels FOR DELETE
  TO authenticated
  USING (
    (select auth.uid()) = created_by
    OR (select private.has_role('admin'::public.app_role))
  );

DROP TRIGGER IF EXISTS novels_updated_at ON public.novels;
CREATE TRIGGER novels_updated_at
  BEFORE UPDATE ON public.novels
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. CHAPTERS TABLE (CHƯƠNG TRUYỆN CHỮ)
CREATE TABLE IF NOT EXISTS public.chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  novel_id uuid NOT NULL REFERENCES public.novels(id) ON DELETE CASCADE,
  chapter_number integer NOT NULL DEFAULT 1,
  volume_title text NOT NULL DEFAULT '',
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  word_count integer NOT NULL DEFAULT 0,
  views bigint NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chapters_novel_number ON public.chapters(novel_id, chapter_number ASC);
CREATE INDEX IF NOT EXISTS idx_chapters_created_at ON public.chapters(created_at DESC);

ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.chapters TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.chapters TO authenticated;
GRANT ALL ON public.chapters TO service_role;

DROP POLICY IF EXISTS "chapters_select_published_or_owner" ON public.chapters;
CREATE POLICY "chapters_select_published_or_owner"
  ON public.chapters FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    OR EXISTS (
      SELECT 1 FROM public.novels n
      WHERE n.id = novel_id
        AND (
          n.created_by = (select auth.uid())
          OR (select private.has_role('admin'::public.app_role))
        )
    )
  );

DROP POLICY IF EXISTS "chapters_insert_owner_or_admin" ON public.chapters;
CREATE POLICY "chapters_insert_owner_or_admin"
  ON public.chapters FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.novels n
      WHERE n.id = novel_id
        AND (
          n.created_by = (select auth.uid())
          OR (select private.has_role('admin'::public.app_role))
        )
    )
  );

DROP POLICY IF EXISTS "chapters_update_owner_or_admin" ON public.chapters;
CREATE POLICY "chapters_update_owner_or_admin"
  ON public.chapters FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.novels n
      WHERE n.id = novel_id
        AND (
          n.created_by = (select auth.uid())
          OR (select private.has_role('admin'::public.app_role))
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.novels n
      WHERE n.id = novel_id
        AND (
          n.created_by = (select auth.uid())
          OR (select private.has_role('admin'::public.app_role))
        )
    )
  );

DROP POLICY IF EXISTS "chapters_delete_owner_or_admin" ON public.chapters;
CREATE POLICY "chapters_delete_owner_or_admin"
  ON public.chapters FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.novels n
      WHERE n.id = novel_id
        AND (
          n.created_by = (select auth.uid())
          OR (select private.has_role('admin'::public.app_role))
        )
    )
  );

DROP TRIGGER IF EXISTS chapters_updated_at ON public.chapters;
CREATE TRIGGER chapters_updated_at
  BEFORE UPDATE ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Tự động tính word_count khi lưu chương
CREATE OR REPLACE FUNCTION public.compute_chapter_word_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  cleaned text;
BEGIN
  cleaned := btrim(regexp_replace(COALESCE(NEW.content, ''), '\s+', ' ', 'g'));
  IF cleaned = '' THEN
    NEW.word_count := 0;
  ELSE
    NEW.word_count := COALESCE(array_length(string_to_array(cleaned, ' '), 1), 0);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_compute_chapter_word_count ON public.chapters;
CREATE TRIGGER trg_compute_chapter_word_count
  BEFORE INSERT OR UPDATE OF content ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.compute_chapter_word_count();

-- Tự động đồng bộ tổng số chương, tổng số chữ & thời gian chương mới nhất sang bảng novels
CREATE OR REPLACE FUNCTION public.sync_novel_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _novel_id uuid;
BEGIN
  _novel_id := COALESCE(NEW.novel_id, OLD.novel_id);

  UPDATE public.novels n
  SET
    chapter_count = COALESCE((
      SELECT count(*)::integer
      FROM public.chapters c
      WHERE c.novel_id = _novel_id AND c.is_published = true
    ), 0),
    word_count = COALESCE((
      SELECT sum(c.word_count)::integer
      FROM public.chapters c
      WHERE c.novel_id = _novel_id AND c.is_published = true
    ), 0),
    latest_chapter_at = COALESCE((
      SELECT max(c.created_at)
      FROM public.chapters c
      WHERE c.novel_id = _novel_id AND c.is_published = true
    ), n.created_at),
    updated_at = now()
  WHERE n.id = _novel_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_novel_stats ON public.chapters;
CREATE TRIGGER trg_sync_novel_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.sync_novel_stats();

-- Safe RPC: Tăng lượt đọc chương và truyện
CREATE OR REPLACE FUNCTION public.increment_chapter_view(_chapter_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _novel_id uuid;
BEGIN
  UPDATE public.chapters
  SET views = views + 1
  WHERE id = _chapter_id AND is_published = true
  RETURNING novel_id INTO _novel_id;

  IF _novel_id IS NOT NULL THEN
    UPDATE public.novels
    SET views = views + 1
    WHERE id = _novel_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_chapter_view(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_chapter_view(uuid) TO anon, authenticated, service_role;

-- 8. BOOKMARKS TABLE (TỦ TRUYỆN ĐÁNH DẤU)
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  novel_id uuid NOT NULL REFERENCES public.novels(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, novel_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.bookmarks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookmarks_novel ON public.bookmarks(novel_id);

ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.bookmarks TO authenticated;
GRANT ALL ON public.bookmarks TO service_role;

DROP POLICY IF EXISTS "bookmarks_select_own" ON public.bookmarks;
CREATE POLICY "bookmarks_select_own"
  ON public.bookmarks FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "bookmarks_insert_own" ON public.bookmarks;
CREATE POLICY "bookmarks_insert_own"
  ON public.bookmarks FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "bookmarks_delete_own" ON public.bookmarks;
CREATE POLICY "bookmarks_delete_own"
  ON public.bookmarks FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- 9. READING HISTORY TABLE (LỊCH SỬ ĐỌC TRUYỆN)
CREATE TABLE IF NOT EXISTS public.reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  novel_id uuid NOT NULL REFERENCES public.novels(id) ON DELETE CASCADE,
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  chapter_number integer NOT NULL DEFAULT 1,
  scroll_percent smallint NOT NULL DEFAULT 0 CHECK (scroll_percent BETWEEN 0 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, novel_id)
);

CREATE INDEX IF NOT EXISTS idx_reading_history_user ON public.reading_history(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_reading_history_novel ON public.reading_history(novel_id);
CREATE INDEX IF NOT EXISTS idx_reading_history_chapter ON public.reading_history(chapter_id);

ALTER TABLE public.reading_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reading_history TO authenticated;
GRANT ALL ON public.reading_history TO service_role;

DROP POLICY IF EXISTS "history_select_own" ON public.reading_history;
CREATE POLICY "history_select_own"
  ON public.reading_history FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "history_insert_own" ON public.reading_history;
CREATE POLICY "history_insert_own"
  ON public.reading_history FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "history_update_own" ON public.reading_history;
CREATE POLICY "history_update_own"
  ON public.reading_history FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "history_delete_own" ON public.reading_history;
CREATE POLICY "history_delete_own"
  ON public.reading_history FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP TRIGGER IF EXISTS reading_history_updated_at ON public.reading_history;
CREATE TRIGGER reading_history_updated_at
  BEFORE UPDATE ON public.reading_history
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 10. COMMENTS TABLE (BÌNH LUẬN TRUYỆN & CHƯƠNG)
CREATE TABLE IF NOT EXISTS public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  novel_id uuid NOT NULL REFERENCES public.novels(id) ON DELETE CASCADE,
  chapter_id uuid REFERENCES public.chapters(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (length(btrim(content)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comments_novel ON public.comments(novel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_chapter ON public.comments(chapter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_user ON public.comments(user_id);

ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.comments TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;

DROP POLICY IF EXISTS "comments_select_public" ON public.comments;
CREATE POLICY "comments_select_public"
  ON public.comments FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "comments_insert_own" ON public.comments;
CREATE POLICY "comments_insert_own"
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "comments_update_own_or_admin" ON public.comments;
CREATE POLICY "comments_update_own_or_admin"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR (select private.has_role('admin'::public.app_role))
  )
  WITH CHECK (
    (select auth.uid()) = user_id
    OR (select private.has_role('admin'::public.app_role))
  );

DROP POLICY IF EXISTS "comments_delete_own_or_admin" ON public.comments;
CREATE POLICY "comments_delete_own_or_admin"
  ON public.comments FOR DELETE
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR (select private.has_role('admin'::public.app_role))
  );

DROP TRIGGER IF EXISTS comments_updated_at ON public.comments;
CREATE TRIGGER comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 11. RATINGS TABLE (CHẤM ĐIỂM & ĐÁNH GIÁ TRUYỆN)
CREATE TABLE IF NOT EXISTS public.ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  novel_id uuid NOT NULL REFERENCES public.novels(id) ON DELETE CASCADE,
  score smallint NOT NULL CHECK (score BETWEEN 1 AND 5),
  review text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, novel_id)
);

CREATE INDEX IF NOT EXISTS idx_ratings_novel ON public.ratings(novel_id);
CREATE INDEX IF NOT EXISTS idx_ratings_user ON public.ratings(user_id);

ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.ratings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ratings TO authenticated;
GRANT ALL ON public.ratings TO service_role;

DROP POLICY IF EXISTS "ratings_select_public" ON public.ratings;
CREATE POLICY "ratings_select_public"
  ON public.ratings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "ratings_insert_own" ON public.ratings;
CREATE POLICY "ratings_insert_own"
  ON public.ratings FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "ratings_update_own" ON public.ratings;
CREATE POLICY "ratings_update_own"
  ON public.ratings FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "ratings_delete_own_or_admin" ON public.ratings;
CREATE POLICY "ratings_delete_own_or_admin"
  ON public.ratings FOR DELETE
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR (select private.has_role('admin'::public.app_role))
  );

DROP TRIGGER IF EXISTS ratings_updated_at ON public.ratings;
CREATE TRIGGER ratings_updated_at
  BEFORE UPDATE ON public.ratings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 12. STORAGE BUCKET: novel-covers (ẢNH BÌA TRUYỆN)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'novel-covers',
  'novel-covers',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "novel_covers_public_read" ON storage.objects;
CREATE POLICY "novel_covers_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'novel-covers');

DROP POLICY IF EXISTS "novel_covers_contributor_insert" ON storage.objects;
CREATE POLICY "novel_covers_contributor_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'novel-covers'
    AND (
      (select private.has_role('contributor'::public.app_role))
      OR (select private.has_role('admin'::public.app_role))
    )
  );

DROP POLICY IF EXISTS "novel_covers_contributor_update" ON storage.objects;
CREATE POLICY "novel_covers_contributor_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'novel-covers'
    AND (
      owner_id = (select auth.uid())::text
      OR (select private.has_role('admin'::public.app_role))
    )
  )
  WITH CHECK (
    bucket_id = 'novel-covers'
    AND (
      owner_id = (select auth.uid())::text
      OR (select private.has_role('admin'::public.app_role))
    )
  );

DROP POLICY IF EXISTS "novel_covers_contributor_delete" ON storage.objects;
CREATE POLICY "novel_covers_contributor_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'novel-covers'
    AND (
      owner_id = (select auth.uid())::text
      OR (select private.has_role('admin'::public.app_role))
    )
  );

-- 13. REALTIME REPLICATION CHO BÌNH LUẬN TRỰC TIẾP
ALTER TABLE public.comments REPLICA IDENTITY FULL;
DO $$ BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
END $$;

-- 14. DỮ LIỆU MẪU KHỞI ĐẦU (CHỈ THÊM NẾU BẢNG TRUYỆN ĐANG TRỐNG)
DO $$
DECLARE
  n1 uuid := '11111111-1111-4111-8111-111111111101';
  n2 uuid := '11111111-1111-4111-8111-111111111102';
  n3 uuid := '11111111-1111-4111-8111-111111111103';
  n4 uuid := '11111111-1111-4111-8111-111111111104';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.novels LIMIT 1) THEN
    INSERT INTO public.novels (id, title, slug, author, translator, synopsis, cover_url, genres, tags, status, featured, views)
    VALUES
      (
        n1,
        'Vạn Cổ Kiếm Tôn',
        'van-co-kiem-ton',
        'Thanh Phong Khách',
        'Mê Truyện Các',
        E'Giữa đại lục Thương Lan rộng lớn vô biên, vạn tộc san sát, tông môn mọc lên như nấm.\n\nLục Trần vốn là thiếu niên phế mạch nơi trấn Thanh Vân nhỏ bé, tình cờ nhặt được một mảnh tàn kiếm gỉ sét bên bờ vực cổ. Từ khoảnh khắc tàn kiếm thức tỉnh **Thái Sơ Kiếm Điển**, con đường nghịch thiên tu hành chính thức mở ra.\n\n- Một kiếm trảm tinh hà, vạn kiếp bất diệt.\n- Bước qua cửu thiên thập địa, hỏi thế gian ai xứng làm đối thủ?',
        'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
        ARRAY['Tiên Hiệp', 'Huyền Huyễn', 'Kiếm Hiệp'],
        ARRAY['Kiếm Đạo', 'Nhiệt Huyết', 'Vô Địch'],
        'ongoing',
        true,
        12840
      ),
      (
        n2,
        'Ta Có Hệ Thống Đọc Sách Thần Cấp',
        'ta-co-he-thong-doc-sach-than-cap',
        'Mặc Vũ Giang Nam',
        'Tàng Thư Viện Nhỏ',
        E'Xuyên không vào thế giới cao võ đầy rẫy hung thú ngoài thành, Tô Minh chỉ là một thủ thư bình thường của Học viện Tinh Hải.\n\nMay mắn thay, **Hệ Thống Đọc Sách Thần Cấp** thức tỉnh đúng lúc: chỉ cần đọc hết một cuốn bí tịch, công pháp hay tiểu thuyết, cậu đều có thể lĩnh ngộ tinh hoa bên trong!\n\n> "Ngươi khổ luyện mười năm mới đạt Tiểu Thành? Xin lỗi, ta vừa lật xong trang cuối đã Viên Mãn rồi!"',
        'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=600&q=80',
        ARRAY['Đô Thị', 'Hệ Thống', 'Xuyên Không'],
        ARRAY['Sảng Văn', 'Hài Hước', 'Học Viện'],
        'ongoing',
        true,
        9520
      ),
      (
        n3,
        'Ánh Trăng Nơi Thành Phố Ngủ Quên',
        'anh-trang-noi-thanh-pho-ngu-quen',
        'Hạ An Nhiên',
        'Bản Sáng Tác',
        E'Sau năm năm du học trở về Sài Gòn, Lâm Hạ gặp lại Cố Minh Triết — người từng cùng cô đi qua những cơn mưa rào tuổi mười bảy rồi lặng lẽ biến mất không một lời từ biệt.\n\nMột người giờ là kiến trúc sư phục dựng di sản cổ, một người là bác sĩ ngoại khoa luôn thức trắng dưới ánh đèn phòng mổ. Giữa thành phố không ngủ, những lá thư chưa kịp gửi năm xưa dần được mở lại...',
        'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=80',
        ARRAY['Ngôn Tình', 'Đô Thị', 'Chữa Lành'],
        ARRAY['Thanh Xuân', 'Gương Vỡ Lại Lành', 'Hiện Đại'],
        'completed',
        true,
        18450
      ),
      (
        n4,
        'Hồ Sơ Bí Ẩn Đêm Mưa',
        'ho-so-bi-an-dem-mua',
        'Trần Mặc',
        'Nhóm Dịch Đêm Khuya',
        E'Một tiệm đồng hồ cổ nằm sâu trong con hẻm nhỏ chỉ mở cửa sau mười một giờ đêm.\n\nMỗi chiếc đồng hồ dừng kim được mang tới đây đều gắn với một vụ án chưa có lời giải hoặc một ký ức bị đánh cắp. Thám tử tư Kỳ Phong cùng cô chủ tiệm bí ẩn bắt đầu lần theo sợi dây định mệnh ẩn sau mười hai tiếng chuông ngân.',
        'https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?auto=format&fit=crop&w=600&q=80',
        ARRAY['Linh Dị', 'Trinh Thám', 'Huyền Huyễn'],
        ARRAY['Phá Án', 'Bí Ẩn', 'Logic'],
        'ongoing',
        false,
        6310
      );

    INSERT INTO public.chapters (novel_id, chapter_number, volume_title, title, content, views)
    VALUES
      (
        n1,
        1,
        'Quyển 1: Thanh Vân Khởi Phong',
        'Tàn kiếm bên bờ vực cổ',
        E'Gió thu thổi qua dãy núi Thanh Vân mang theo hơi lạnh buốt giá của sương sớm.\n\nLục Trần khoác chiếc áo vải bạc màu, lưng đeo gùi thuốc vừa hái được trên vách đá dựng đứng. Năm nay hắn tròn mười sáu tuổi, nhưng kinh mạch trong cơ thể lại tắc nghẽn bẩm sinh, suốt ba năm ròng ở ngoại môn Thanh Vân Tông vẫn dừng lại ở Luyện Khí tầng một.\n\n"Chỉ còn ba ngày nữa là kỳ khảo hạch cuối năm rồi..." Lục Trần khẽ thở dài, bàn tay siết chặt dây gùi.\n\nĐúng lúc hắn chuẩn bị men theo lối mòn xuống núi, một tia chớp tím bất chợt xé toạc tầng mây dày đặc phía vực Đoạn Hồn. Mặt đất dưới chân rung chuyển dữ dội, vài tảng đá vụn lăn lóc xuống khe sâu thăm thẳm.\n\nKhi bụi mù tan dần, giữa khe nứt đá xanh hiện ra một thanh đoản kiếm gỉ sét chỉ còn một nửa lưỡi. Kỳ lạ thay, dù trải qua bao năm tháng phong sương, xung quanh thanh tàn kiếm ấy không hề có lấy một ngọn cỏ dại nào mọc nổi.\n\nLục Trần do dự một thoáng rồi cúi người nhặt lên. Ngay khoảnh khắc đầu ngón tay chạm vào chuôi kiếm lạnh ngắt, một luồng kiếm ý cổ xưa như vượt qua vạn năm thời gian ầm ầm chấn động thức hải của hắn!\n\n"Thái Sơ Kiếm Điển — Phá rồi mới lập, vạn mạch quy tông!"\n\nTừng dòng cổ tự vàng óng hiện lên rõ mồn một trong tâm trí. Luồng linh khí vốn ứ đọng suốt mười sáu năm trong cơ thể Lục Trần bỗng sôi trào như sông lớn vỡ đê, cuốn phăng mọi xiềng xích!',
        420
      ),
      (
        n1,
        2,
        'Quyển 1: Thanh Vân Khởi Phong',
        'Nhất kiếm kinh hồng',
        E'Suốt một đêm tĩnh tọa bên sườn núi, hơi thở của Lục Trần đã hoàn toàn thay đổi.\n\nNếu trước kia linh lực của hắn mỏng manh như sợi tơ trước gió, thì giờ đây mỗi nhịp hô hấp đều mang theo tiếng ngân khe khẽ tựa mũi kiếm vừa ra khỏi vỏ. Luyện Khí tầng hai, tầng ba, rồi chạm thẳng tới đỉnh phong tầng bốn!\n\nSáng hôm sau, diễn võ trường ngoại môn Thanh Vân Tông đã chật kín đệ tử.\n\n"Nhìn kìa, Lục Trần vẫn dám tới dự khảo hạch sao?" Một giọng cười nhạo vang lên từ phía đài cao. Vương Hổ — kẻ luôn ỷ thế có biểu ca ở nội môn — khoanh tay bước ra giữa sân, khí tức Luyện Khí tầng năm tỏa ra hùng hổ.\n\nTrưởng lão coi thi khẽ nhíu mày, cất giọng trầm ổn:\n"Trận thứ bảy: Lục Trần đấu với Vương Hổ. Điểm đến là dừng!"\n\nVương Hổ nhếch môi cười lạnh, chân đạp mạnh xuống nền đá xanh, quyền phong mang theo tiếng gió rít gào lao thẳng về phía trước: "Lục Trần, ngoan ngoãn nhận thua rồi rời tông môn đi!"\n\nĐứng trước đòn tấn công dồn dập, ánh mắt Lục Trần vẫn phẳng lặng như mặt hồ thu. Hắn chỉ khẽ nghiêng người nửa bước, tay phải cầm cành trúc thay kiếm khẽ vạch một đường cong thanh thoát giữa không trung.\n\nXoẹt!\n\nMột luồng kiếm khí vô hình bén nhọn lướt qua. Quyền phong của Vương Hổ lập tức tan rã, cả người hắn bị chấn lùi bảy bước liên tiếp, mũi cành trúc dừng lại cách yết hầu hắn đúng nửa tấc!\n\nCả diễn võ trường chìm vào sự im lặng tuyệt đối.',
        395
      ),
      (
        n2,
        1,
        'Quyển 1: Thư Viện Tinh Hải',
        'Thủ thư tầng bảy',
        E'Thư viện Học viện Tinh Hải có bảy tầng, nhưng tầng cao nhất quanh năm vắng bóng sinh viên.\n\nNguyên nhân rất đơn giản: sáu tầng dưới đều lưu trữ công pháp chiến đấu thực chiến và giáo trình khoa học võ đạo hiện đại, còn tầng bảy chỉ toàn sách cổ chép tay, tạp ký địa lý và những cuốn bí tịch tàn khuyết chẳng ai tu luyện thành công.\n\nTô Minh đặt chồng sách vừa phân loại lên kệ gỗ sồi, tiện tay phủi lớp bụi mỏng trên bìa cuốn «Cơ Sở Dẫn Khí Quyết» cũ kỹ.\n\n[Đinh! Phát hiện ký chủ hoàn thành kiểm duyệt 1.000 đầu sách đầu tiên.]\n[Hệ Thống Đọc Sách Thần Cấp chính thức kích hoạt!]\n\nTô Minh khựng người, chớp mắt nhìn dòng chữ xanh nhạt lơ lửng ngay trước võng mạc.\n\n"Ba năm kể từ ngày xuyên không, cuối cùng kim thủ chỉ cũng chịu lên tiếng rồi?" Tim cậu đập thình thịch đầy phấn khích.\n\nCậu thử mở trang đầu tiên của cuốn «Cơ Sở Dẫn Khí Quyết» ra đọc chăm chú. Từng dòng chú giải khô khan trôi qua chưa đầy mười phút, khi trang giấy cuối cùng khép lại, âm thanh quen thuộc lại vang lên trong đầu:\n\n[Chúc mừng ký chủ đọc xong «Cơ Sở Dẫn Khí Quyết»!]\n[Phần thưởng: Độ thông thạo Dẫn Khí Quyết đạt cấp Viên Mãn + Khí huyết tăng 1.5 điểm!]\n\nMột luồng nhiệt lưu ấm áp tức khắc lan tỏa khắp tứ chi bách hài. Tô Minh ngẩng đầu nhìn hàng vạn cuốn sách xếp kín dãy hành lang tầng bảy, khóe môi bất giác cong lên rạng rỡ:\n\n"Xem ra công việc thủ thư này... ta phải gắn bó lâu dài rồi!"',
        380
      ),
      (
        n3,
        1,
        'Phần 1: Mùa Mưa Năm Ấy',
        'Chuyến bay đêm về lại Sài Gòn',
        E'Máy bay hạ cánh xuống sân bay Tân Sơn Nhất khi đồng hồ đã điểm mười một giờ khuya.\n\nNgoài khung cửa kính, một cơn mưa cuối thu vừa tạnh để lại mặt đường ướt loáng phản chiếu ánh đèn vàng ấm áp. Lâm Hạ kéo chiếc vali bạc đi qua sảnh đón khách, hít một hơi thật sâu mùi không khí ẩm đặc trưng của thành phố mà cô đã xa cách tròn năm năm.\n\n"Hạ! Bên này!"\n\nCô bạn thân Khánh Linh vẫy tay rối rít từ phía hàng rào chắn, chạy tới ôm chầm lấy cô: "Cậu gầy đi đấy nhé! Đi thôi, tớ đặt sẵn cháo ếch nóng hổi cho cậu rồi."\n\nChiếc taxi lướt chậm qua đại lộ rợp bóng cây sao đen. Lâm Hạ tựa đầu vào cửa kính, ánh mắt vô tình lướt qua tòa nhà bệnh viện trung tâm vừa sáng đèn cấp cứu ở ngã tư phía trước.\n\nDưới mái hiên ướt mưa của sảnh khoa Ngoại, một người đàn ông cao gầy trong chiếc áo blouse trắng đang cúi đầu châm điếu thuốc nhưng lại thôi, chỉ lặng lẽ kẹp giữa hai ngón tay rồi ngước nhìn bầu trời đêm.\n\nDù chỉ là hai giây lướt qua trong ánh đèn xe mờ ảo, nhịp tim Lâm Hạ vẫn khựng lại một nhịp.\n\nCố Minh Triết.\n\nNăm năm trôi qua, đường nét gương mặt ấy đã điềm tĩnh và sắc sảo hơn rất nhiều so với chàng trai mười tám tuổi từng che ô cho cô suốt con đường Nguyễn Du ngập nước năm nào.',
        365
      ),
      (
        n4,
        1,
        'Hồ Sơ 01: Chiếc Đồng Hồ Quả Quýt',
        'Vị khách lúc mười hai giờ kém năm',
        E'Chuông gió bằng đồng treo trước hiên tiệm Thời Gian Cũ khẽ ngân lên hai tiếng lanh lảnh.\n\nKỳ Phong đặt tách cà phê đen xuống mặt bàn gỗ mun, ngước nhìn người đàn ông vừa bước vào. Áo măng tô xám của vị khách ướt sẫm nước mưa, bàn tay run rẩy đặt lên quầy kính một chiếc đồng hồ quả quýt bằng bạc đã xỉn màu.\n\n"Cô chủ... tôi nghe người ta nói tiệm này có thể sửa được những chiếc đồng hồ dừng lại vì oán niệm?" Giọng ông ta khàn đặc.\n\nTừ sau tấm rèm nhung đỏ, thiếu nữ mặc sườn xám màu mực nhạt chậm rãi bước ra. Đôi mắt đen thẫm của nàng dừng lại trên mặt kính nứt hình mạng nhện của chiếc đồng hồ: kim giờ và kim phút đều kẹt cứng ở con số 11 giờ 55 phút.\n\n"Đồng hồ dừng lúc mười hai giờ kém năm đêm ngày mười bốn tháng bảy, ba năm trước." Nàng khẽ chạm đầu ngón tay lên nắp bạc chạm hoa văn cổ, giọng nói nhẹ như khói sương. "Nhưng thứ ông thật sự muốn tìm không phải là nhịp chạy của bánh răng, mà là người đã biến mất trong căn phòng khóa kín đêm hôm đó, đúng chứ?"\n\nSắc mặt vị khách tái nhợt trong chớp mắt.\n\nKỳ Phong khẽ mở cuốn sổ tay da bò trên bàn, đầu bút máy bắt đầu ghi xuống dòng đầu tiên của hồ sơ đêm mưa.',
        355
      );
  END IF;
END $$;
