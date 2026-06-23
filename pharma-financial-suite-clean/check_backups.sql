-- ============================================================
-- شغّل هذا في SQL Editor في لوحة تحكم Supabase
-- الهدف: التحقق من وجود نسخ احتياطية محفوظة تلقائياً يمكن استخدامها
-- لاستعادة البيانات قبل أي خطوة أخرى
-- ============================================================

-- 1) عرض كل النسخ الاحتياطية المتاحة، الأحدث أولاً
SELECT
  id,
  created_at,
  bytes,
  jsonb_array_length(coalesce(snapshot->'sales', '[]'::jsonb))      as sales_count,
  jsonb_array_length(coalesce(snapshot->'purchases', '[]'::jsonb))  as purchases_count,
  jsonb_array_length(coalesce(snapshot->'cashMoves', '[]'::jsonb))  as cash_moves_count,
  jsonb_array_length(coalesce(snapshot->'suppliers', '[]'::jsonb))  as suppliers_count
FROM app_backups
WHERE workspace_id = 'main_workspace'
ORDER BY created_at DESC
LIMIT 30;

-- ============================================================
-- إذا وجدت في النتائج أعلاه نسخة قديمة (قبل وقت المسح) وفيها
-- بيانات حقيقية (sales_count أو purchases_count أكبر من صفر) —
-- هذه هي النسخة التي يجب استعادتها.
--
-- لاستعادتها يدوياً، خذ الـ id الخاص بها واستخدمه هنا:
-- ============================================================

-- 2) استعادة نسخة معينة (استبدل 'PASTE_ID_HERE' بالـ id الصحيح من النتيجة أعلاه)
-- شغّل هذا فقط بعد التأكد من الـ id الصحيح:
/*
UPDATE app_state
SET data = (SELECT snapshot FROM app_backups WHERE id = 'PASTE_ID_HERE'),
    updated_at = now(),
    updated_by = 'manual_restore'
WHERE workspace_id = 'main_workspace';
*/

-- 3) تأكيد نجاح الاستعادة (شغّل بعد الخطوة 2)
SELECT
  jsonb_array_length(coalesce(data->'sales', '[]'::jsonb))      as sales_count,
  jsonb_array_length(coalesce(data->'purchases', '[]'::jsonb))  as purchases_count,
  updated_at
FROM app_state
WHERE workspace_id = 'main_workspace';
