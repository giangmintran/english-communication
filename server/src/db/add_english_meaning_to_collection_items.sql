-- ========================================================
-- Migration: Bổ sung cột `english_meaning` cho `collection_items`
-- Lưu nghĩa giải thích bằng tiếng Anh tách biệt với `vietnamese_meaning`
-- ========================================================

ALTER TABLE public.collection_items
ADD COLUMN IF NOT EXISTS english_meaning TEXT;
