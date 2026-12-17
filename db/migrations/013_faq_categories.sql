-- Categorías para FAQs: la categoría define el título de sección en /preguntas-frecuentes.
ALTER TABLE faqs
  ADD COLUMN category VARCHAR(120) NOT NULL DEFAULT '' AFTER service_id;

-- Backfill: las preguntas globales quedan como "Consultas generales".
UPDATE faqs
SET category = 'Consultas generales'
WHERE (service_id IS NULL OR service_id = '') AND (category = '' OR category IS NULL);

-- Backfill: las preguntas vinculadas a un servicio usan el nombre del servicio como categoría.
UPDATE faqs f
JOIN services s ON s.id = f.service_id
SET f.category = s.title
WHERE f.service_id IS NOT NULL AND f.service_id <> '' AND (f.category = '' OR f.category IS NULL);
