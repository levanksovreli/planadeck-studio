-- ============================================================================
-- PlanaDeck Studio — Scalability, Index & RLS Performance Migration
-- Target: PostgreSQL / Supabase (hundreds of teams, thousands of tickets)
-- Safe to run multiple times (fully idempotent).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Core Relational Foreign-Key & Tenant Filter Indexes
-- ----------------------------------------------------------------------------
-- Note: Supabase queries in src/storage/repository.ts and authRepository.ts
-- filter tightly by user_id / board_id / id. PostgreSQL does NOT automatically
-- index foreign key or filter columns unless they are the leading PK column.

-- boards: tenant isolation & deterministic pagination (load() orders by id)
CREATE INDEX IF NOT EXISTS idx_boards_user_id
  ON public.boards (user_id);

CREATE INDEX IF NOT EXISTS idx_boards_user_id_id
  ON public.boards (user_id, id);

-- tickets: tenant isolation, board FK joins/deletes, and deterministic pagination
CREATE INDEX IF NOT EXISTS idx_tickets_user_id
  ON public.tickets (user_id);

CREATE INDEX IF NOT EXISTS idx_tickets_board_id
  ON public.tickets (board_id);

CREATE INDEX IF NOT EXISTS idx_tickets_user_id_board_id
  ON public.tickets (user_id, board_id);

CREATE INDEX IF NOT EXISTS idx_tickets_user_id_id
  ON public.tickets (user_id, id);

-- ----------------------------------------------------------------------------
-- 2. Optional Top-Level Column Indexes (applied if columns exist in schema)
-- ----------------------------------------------------------------------------
-- Supports deployments that promote workspace_id, status, assignee_id, or
-- created_at to top-level columns alongside JSONB payloads.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'boards' AND column_name = 'workspace_id'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_boards_workspace_id ON public.boards (workspace_id)';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'boards' AND column_name = 'created_at'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_boards_user_created_at ON public.boards (user_id, created_at DESC)';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'tickets' AND column_name = 'workspace_id'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_tickets_workspace_id ON public.tickets (workspace_id)';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'tickets' AND column_name = 'status'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_tickets_board_status ON public.tickets (board_id, status)';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'tickets' AND column_name = 'assignee_id'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_tickets_assignee_id ON public.tickets (assignee_id)';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'tickets' AND column_name = 'created_at'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_tickets_board_created_at ON public.tickets (board_id, created_at DESC)';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'created_at'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles (created_at DESC)';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. JSONB Expression & GIN Indexes for Ticket Metadata
-- ----------------------------------------------------------------------------
-- Accelerates filtering/sorting on status, columnId, assignee, and createdAt
-- stored inside tickets.data without requiring full sequential scans.
CREATE INDEX IF NOT EXISTS idx_tickets_jsonb_status
  ON public.tickets ((data -> 'item' ->> 'status'))
  WHERE (data -> 'item' ->> 'status') IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tickets_jsonb_column_id
  ON public.tickets ((data -> 'item' ->> 'columnId'))
  WHERE (data -> 'item' ->> 'columnId') IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tickets_jsonb_assignee
  ON public.tickets ((data -> 'item' ->> 'assignee'))
  WHERE (data -> 'item' ->> 'assignee') IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tickets_jsonb_created_at
  ON public.tickets ((data -> 'item' ->> 'createdAt'))
  WHERE (data -> 'item' ->> 'createdAt') IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tickets_data_gin
  ON public.tickets USING gin (data jsonb_path_ops);

-- ----------------------------------------------------------------------------
-- 4. Strict & Efficient Row-Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
-- Uses `(select auth.uid())` initPlan caching so PostgreSQL evaluates the
-- authenticated user ID once per query instead of once per scanned row.

-- PROFILES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (select auth.uid()));

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (id = (select auth.uid()));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

-- BOARDS
ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "boards_select_own" ON public.boards;
CREATE POLICY "boards_select_own"
  ON public.boards
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "boards_insert_own" ON public.boards;
CREATE POLICY "boards_insert_own"
  ON public.boards
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "boards_update_own" ON public.boards;
CREATE POLICY "boards_update_own"
  ON public.boards
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "boards_delete_own" ON public.boards;
CREATE POLICY "boards_delete_own"
  ON public.boards
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- TICKETS
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tickets_select_own" ON public.tickets;
CREATE POLICY "tickets_select_own"
  ON public.tickets
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "tickets_insert_own" ON public.tickets;
CREATE POLICY "tickets_insert_own"
  ON public.tickets
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.boards b
      WHERE b.id = tickets.board_id
        AND b.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "tickets_update_own" ON public.tickets;
CREATE POLICY "tickets_update_own"
  ON public.tickets
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.boards b
      WHERE b.id = tickets.board_id
        AND b.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "tickets_delete_own" ON public.tickets;
CREATE POLICY "tickets_delete_own"
  ON public.tickets
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));
