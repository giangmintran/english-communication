-- ============================================================================
-- Part 99: Sync total_phrases counts on public.collections
-- Run this last after all item parts finish
-- ============================================================================
UPDATE public.collections c
SET total_phrases = COALESCE((
  SELECT COUNT(*) FROM public.collection_items ci WHERE ci.collection_id = c.id
), 0);

SELECT id, title, total_phrases FROM public.collections ORDER BY order_index;
