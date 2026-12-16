-- Incremental Migration: Add Dual Payment Support (Chapa + Receipt Upload)
-- Run this in Supabase Dashboard -> SQL Editor -> New query on your existing project

-- 1. Add payment & receipt tracking columns to onlinesh."order"
ALTER TABLE onlinesh."order"
  ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'chapa'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'paid'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS payment_ref text,
  ADD COLUMN IF NOT EXISTS receipt_image_path text,
  ADD COLUMN IF NOT EXISTS receipt_image_url text;

-- 2. Create private Supabase Storage bucket for payment receipt images
INSERT INTO storage.buckets (id, name, public)
VALUES ('payment_receipts', 'payment_receipts', false)
ON CONFLICT (id) DO NOTHING;
