-- Diciembre 2026: reorganización de servicios, audiencias, visibilidad y páginas editables.
-- Migración no destructiva: no elimina servicios, preguntas ni contenido existente.

-- Visibilidad del servicio en el catálogo público. Los servicios ocultos siguen
-- existiendo y pueden usarse como páginas internas editables (Planes, Capacitaciones, etc.).
ALTER TABLE services
  ADD COLUMN visible TINYINT(1) NOT NULL DEFAULT 1 AFTER featured;

-- Clasificación por tipo de empresa. Un servicio puede pertenecer a una o a ambas.
CREATE TABLE IF NOT EXISTS service_audiences (
  service_id VARCHAR(64) NOT NULL,
  audience ENUM('elaboradores', 'importadores') NOT NULL,
  PRIMARY KEY (service_id, audience),
  KEY idx_service_audiences_audience (audience),
  CONSTRAINT fk_service_audiences_service
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1. Habilitaciones en RUNAEV (incluye habilitación de vehículos gestionada por RUNAEV).
UPDATE services
SET title = 'Habilitaciones en RUNAEV',
    slug = 'habilitaciones-en-runaev',
    seo_title = 'Habilitaciones en RUNAEV | Kaizen',
    seo_description = 'Habilitación de locales y de vehículos para transporte de alimentos gestionada mediante RUNAEV.'
WHERE id = 'service-habilitacion-locales';

UPDATE services
SET short_description = CASE
      WHEN short_description = 'Habilitación de locales y acompañamiento en los trámites que dependen de terceros.'
      THEN 'Habilitación de locales y vehículos ante RUNAEV, con acompañamiento en los trámites que dependen de terceros.'
      ELSE short_description END,
    description = CASE
      WHEN description = 'Definimos los requisitos según el rubro, revisamos el local antes de la inspección y coordinamos los trámites con los organismos y técnicos que correspondan.'
      THEN 'Definimos los requisitos según el rubro, revisamos el local antes de la inspección y coordinamos los trámites con los organismos y técnicos que correspondan. La habilitación de vehículos para transporte de alimentos se gestiona mediante RUNAEV.'
      ELSE description END,
    intro = CASE
      WHEN intro = 'Habilitar un local es más simple cuando los requisitos se conocen antes de alquilar, reformar o abrir.'
      THEN 'Habilitar un local o un vehículo es más simple cuando los requisitos se conocen antes de alquilar, reformar, abrir o salir a la ruta.'
      ELSE intro END
WHERE id = 'service-habilitacion-locales';

-- Incorpora la sección de vehículos solo si todavía no fue agregada, sin borrar contenido editado.
UPDATE services
SET content = CONCAT(
      content,
      '\n\n## Vehículos\n\n',
      'La habilitación de vehículos para transporte de alimentos se gestiona mediante RUNAEV. Revisamos las condiciones, la documentación y el circuito de habilitación para que la presentación llegue completa.'
    )
WHERE id = 'service-habilitacion-locales'
  AND content NOT LIKE '%RUNAEV%';

-- 2. LATU y SIGLA unificados, sin duplicar vehículos.
UPDATE services
SET title = 'LATU y SIGLA',
    slug = 'latu-y-sigla',
    seo_title = 'LATU y SIGLA | Kaizen',
    seo_description = 'Gestiones ante LATU y SIGLA, con revisión de requisitos, documentación y seguimiento.'
WHERE id = 'service-latu-sigla-vehiculos';

UPDATE services
SET short_description = CASE
      WHEN short_description = 'Gestiones ante LATU/SIGLA y habilitación de vehículos ante MGAP.'
      THEN 'Gestiones ante LATU y SIGLA, con revisión de requisitos y seguimiento.'
      ELSE short_description END,
    description = CASE
      WHEN description = 'Acompañamos los trámites ante LATU/SIGLA y la habilitación de vehículos de transporte de alimentos ante MGAP, con la documentación y el seguimiento que cada gestión requiere.'
      THEN 'Acompañamos los trámites ante LATU y SIGLA, revisando la documentación y los requisitos aplicables a cada gestión.'
      ELSE description END,
    intro = CASE
      WHEN intro = 'Los trámites de LATU/SIGLA y de vehículos tienen requisitos propios y conviene encararlos con la misma lógica que el resto de las habilitaciones.'
      THEN 'Los trámites ante LATU y SIGLA tienen requisitos propios y conviene encararlos con la misma lógica que el resto de las habilitaciones.'
      ELSE intro END,
    content = CASE
      WHEN content LIKE '%## Vehículos y MGAP%'
      THEN 'Muchas empresas necesitan resolver gestiones específicas ante LATU y SIGLA, además de los registros de producto y local.\n\n## LATU y SIGLA\n\nAcompañamos la presentación y el seguimiento de las gestiones que se realizan ante LATU y SIGLA, revisando antes la documentación y los requisitos aplicables a cada caso.\n\n## Qué incluye\n\n- Revisión de requisitos según el tipo de gestión.\n- Ordenamiento de la documentación de respaldo.\n- Presentación y seguimiento ante LATU y SIGLA.\n- Coordinación con las demás habilitaciones de la empresa.'
      ELSE content END,
    labels = CASE
      WHEN JSON_CONTAINS(labels, JSON_QUOTE('MGAP'))
      THEN JSON_ARRAY('LATU', 'SIGLA')
      ELSE labels END
WHERE id = 'service-latu-sigla-vehiculos';

-- 3. Habilitación de locales y registro de productos ante MGAP (nuevo cuadro).
INSERT IGNORE INTO services
  (id, slug, category, title, short_description, description, intro, content, highlights,
   related_service_id, image, image_alt, icon, labels, keywords, cta_label, cta_href,
   featured, visible, seo_title, seo_description, sort_order)
VALUES
  ('service-mgap', 'habilitacion-y-registro-mgap', 'Habilitaciones',
   'MGAP: habilitación y registro',
   'Habilitación de locales y registro de productos ante el MGAP.',
   'Habilitación de locales y registro de productos ante el Ministerio de Ganadería, Agricultura y Pesca (MGAP).',
   'Gestionamos la habilitación de locales y el registro de productos ante el MGAP.',
   '', '[]', 'service-habilitacion-locales', '/images/service-regulatory.webp',
   'Habilitación de locales y registro de productos ante MGAP', 'file',
   JSON_ARRAY('MGAP'), 'mgap habilitacion locales registro productos',
   'Consultar', '/#contacto', 0, 1,
   'MGAP: habilitación y registro | Kaizen',
   'Habilitación de locales y registro de productos ante el MGAP.',
   11);

-- 4. MSP (nuevo cuadro).
INSERT IGNORE INTO services
  (id, slug, category, title, short_description, description, intro, content, highlights,
   related_service_id, image, image_alt, icon, labels, keywords, cta_label, cta_href,
   featured, visible, seo_title, seo_description, sort_order)
VALUES
  ('service-msp', 'msp', 'Registro de Productos',
   'MSP',
   'Gestiones ante el Ministerio de Salud Pública.',
   'Acompañamiento en gestiones ante el Ministerio de Salud Pública (MSP).',
   'Acompañamiento en gestiones ante el Ministerio de Salud Pública (MSP).',
   '', '[]', 'service-registro-productos', '/images/service-quality.webp',
   'Gestiones ante el Ministerio de Salud Pública', 'badge',
   JSON_ARRAY('MSP'), 'msp ministerio salud publica',
   'Consultar', '/#contacto', 0, 1,
   'MSP | Kaizen',
   'Acompañamiento en gestiones ante el Ministerio de Salud Pública (MSP).',
   12);

-- 5. Páginas internas editables desde el panel, fuera de los 12 cuadros del catálogo.
INSERT IGNORE INTO services
  (id, slug, category, title, short_description, description, intro, content, highlights,
   related_service_id, image, image_alt, icon, labels, keywords, cta_label, cta_href,
   featured, visible, seo_title, seo_description, sort_order)
VALUES
  ('service-planes-analisis', 'planes-de-analisis', '',
   'Planes de análisis',
   'Qué analizar, con qué frecuencia y cómo hacer el seguimiento.',
   'Definimos qué analizar, con qué frecuencia y cómo sostener el seguimiento del plan de análisis.',
   'Los planes de análisis combinan los requisitos aplicables a cada producto con el criterio técnico sobre su sensibilidad y el impacto de un desvío no detectado a tiempo.',
   'La frecuencia de análisis no surge de una tabla única: dos empresas con productos parecidos pueden tener planes distintos y ambas estar en regla. Lo que define el plan es la combinación entre los requisitos aplicables y el criterio técnico.\n\n## Qué incluye\n\n- Definición de qué analizar según el producto y los requisitos aplicables.\n- Frecuencia de análisis y criterios de seguimiento.\n- Organización de la información para sostener el plan en el tiempo.\n\n## Cómo lo abordamos\n\nRevisamos cada caso con criterio técnico, considerando la sensibilidad del producto y qué tan grave sería un desvío no detectado a tiempo.',
   '[{"title":"Qué analizar","description":"Definición según producto y requisitos aplicables."},{"title":"Con qué frecuencia","description":"Criterio técnico y seguimiento en el tiempo."}]',
   'service-quality', '/images/blog/blog-analisis.webp',
   'Análisis de laboratorio con microscopio', 'calendar',
   JSON_ARRAY('Análisis'), 'planes analisis laboratorio ensayos frecuencia',
   'Consultar', '/#contacto', 0, 0,
   'Planes de análisis | Kaizen',
   'Definición de qué analizar, con qué frecuencia y cómo sostener el seguimiento del plan de análisis.',
   90);

INSERT IGNORE INTO services
  (id, slug, category, title, short_description, description, intro, content, highlights,
   related_service_id, image, image_alt, icon, labels, keywords, cta_label, cta_href,
   featured, visible, seo_title, seo_description, sort_order)
VALUES
  ('service-capacitaciones', 'capacitaciones', '',
   'Capacitaciones',
   'Formación aplicada a los procesos y documentos de su empresa.',
   'Formación aplicada a los procesos, documentos y controles reales de su empresa.',
   'La capacitación se diseña sobre los procesos, los documentos y los controles reales de su empresa, para que el equipo pueda aplicar lo aprendido en la operación diaria.',
   'La capacitación se diseña sobre los procesos, los documentos y los controles reales de su empresa, para que el equipo pueda aplicar lo aprendido en la operación diaria.\n\n## Enfoque\n\n- Formación aplicada a los procesos y documentos de la empresa.\n- Contenidos alineados a las necesidades de cada equipo.\n- Modalidad y alcance a definir con Kaizen.\n\nEsta página es informativa y no incluye inscripción, pagos ni funcionalidades adicionales.',
   '[{"title":"Formación aplicada","description":"Contenidos sobre los procesos y documentos reales de la empresa."},{"title":"Alcance a medida","description":"Modalidad y contenidos a definir con Kaizen."}]',
   'service-documentation', '/images/service-documentation.webp',
   'Documentación y formación del equipo', 'graduation',
   JSON_ARRAY('Capacitación'), 'capacitaciones formacion entrenamiento equipo',
   'Consultar', '/#contacto', 0, 0,
   'Capacitaciones | Kaizen',
   'Formación aplicada a los procesos, documentos y controles reales de su empresa.',
   91);

INSERT IGNORE INTO services
  (id, slug, category, title, short_description, description, intro, content, highlights,
   related_service_id, image, image_alt, icon, labels, keywords, cta_label, cta_href,
   featured, visible, seo_title, seo_description, sort_order)
VALUES
  ('service-asesoramiento-tecnico', 'asesoramiento-tecnico', '',
   'Asesoramiento Técnico',
   'Acompañamiento y respuestas a consultas técnicas puntuales.',
   'Asesoramiento técnico para consultas y acompañamiento puntual sobre producto, proceso o cumplimiento.',
   'El asesoramiento técnico brinda acompañamiento y respuestas a consultas puntuales sobre producto, proceso o cumplimiento.',
   'El asesoramiento técnico brinda acompañamiento y respuestas a consultas puntuales sobre producto, proceso o cumplimiento.\n\n## Diferencia con la Dirección Técnica\n\nEl asesoramiento técnico no reemplaza la Dirección Técnica. La Dirección Técnica implica asumir el respaldo técnico permanente de la empresa.',
   '[{"title":"Consultas puntuales","description":"Respuestas técnicas sobre producto, proceso o cumplimiento."},{"title":"Sin reemplazar la Dirección Técnica","description":"La Dirección Técnica mantiene su alcance como servicio permanente."}]',
   'service-direccion-tecnica', '/images/service-quality.webp',
   'Asesoramiento técnico especializado', 'users',
   JSON_ARRAY('Asesoramiento'), 'asesoramiento tecnico consultas acompanamiento',
   'Consultar', '/#contacto', 0, 0,
   'Asesoramiento Técnico | Kaizen',
   'Asesoramiento técnico para consultas y acompañamiento puntual sobre producto, proceso o cumplimiento.',
   92);

-- 6. Asuntos regulatorios: si existe, se retira de la oferta visible sin borrar información.
UPDATE services
SET visible = 0
WHERE id IN ('service-asuntos-regulatorios', 'service-asuntos-regulatorio')
   OR LOWER(title) = 'asuntos regulatorios';

-- 7. Clasificación inicial por tipo de empresa. Queda pendiente de validación por Kaizen.
INSERT IGNORE INTO service_audiences (service_id, audience) VALUES
  ('service-direccion-tecnica', 'elaboradores'),
  ('service-registro-productos', 'elaboradores'),
  ('service-registro-productos', 'importadores'),
  ('service-habilitacion-locales', 'elaboradores'),
  ('service-habilitacion-locales', 'importadores'),
  ('service-labeling', 'elaboradores'),
  ('service-labeling', 'importadores'),
  ('service-safety', 'elaboradores'),
  ('service-ambiente-residuos', 'elaboradores'),
  ('service-latu-sigla-vehiculos', 'importadores'),
  ('service-engineering', 'elaboradores'),
  ('service-quality', 'elaboradores'),
  ('service-documentation', 'elaboradores'),
  ('service-documentation', 'importadores'),
  ('service-mgap', 'elaboradores'),
  ('service-mgap', 'importadores'),
  ('service-msp', 'elaboradores'),
  ('service-msp', 'importadores');

-- 8. La pregunta de vehículos pasa al servicio de Habilitaciones en RUNAEV.
UPDATE faqs
SET service_id = 'service-habilitacion-locales',
    question = '¿Cómo se gestiona la habilitación de vehículos?',
    answer = 'La habilitación de vehículos para transporte de alimentos se gestiona mediante RUNAEV.'
WHERE id = 'faq-latu-2';

UPDATE faqs
SET answer = 'Sí. Acompañamos las gestiones ante MGAP que correspondan.'
WHERE id = 'faq-latu-3';

-- 9. Textos editables nuevos. INSERT IGNORE no pisa valores ya guardados en el panel.
INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
  ('home_priority_title', 'Habilitaciones, registros y dirección técnica.'),
  ('home_priority_note', 'Los tres servicios que más nos piden, con ficha propia y acompañamiento de principio a fin.'),
  ('home_services_title', 'Respaldo técnico para cada etapa.'),
  ('home_services_intro', 'Soluciones para el producto, la operación y el cumplimiento de su empresa. Busque por trámite, producto o necesidad.'),
  ('home_process_title', 'Tres pasos, sin vueltas.'),
  ('home_process_step1_title', 'Diagnóstico'),
  ('home_process_step1_text', 'Relevamos su situación y definimos los requisitos, prioridades y alcance del trabajo.'),
  ('home_process_step2_title', 'Implementación'),
  ('home_process_step2_text', 'Desarrollamos las soluciones técnicas, la documentación y las gestiones acordadas.'),
  ('home_process_step3_title', 'Seguimiento'),
  ('home_process_step3_text', 'Acompañamos la operación, las observaciones y la actualización de sus obligaciones.'),
  ('home_about_title', 'El equipo detrás de Kaizen.'),
  ('home_about_paragraph', 'Trabajamos con industrias, elaboradores, importadores y distribuidores de alimentos. Integramos el conocimiento del producto con la gestión técnica, documental y regulatoria.'),
  ('home_team_title', 'Quién está detrás de cada proyecto.'),
  ('home_blog_title', 'Notas para empezar por lo importante.'),
  ('home_blog_paragraph', 'Información útil para resolver dudas reales sobre habilitaciones, rotulado, importaciones y controles.'),
  ('home_contact_title', '¿Hablamos de su producto?'),
  ('home_contact_paragraph', 'Cuéntenos en qué etapa está y le respondemos con los próximos pasos.'),
  ('mission_title', 'Nuestra misión'),
  ('mission_text', ''),
  ('vision_title', 'Nuestra visión'),
  ('vision_text', ''),
  ('social_linkedin', ''),
  ('social_instagram', ''),
  ('social_facebook', ''),
  ('services_page_title', 'Respaldo técnico para cada etapa.'),
  ('services_page_intro', 'Soluciones para el producto, la operación y el cumplimiento de su empresa. Cada servicio tiene su ficha con alcance, entregables y preguntas frecuentes.'),
  ('services_seo_title', 'Servicios de consultoría alimentaria | Kaizen'),
  ('services_seo_description', 'Servicios de ingeniería, calidad, inocuidad, dirección técnica, registros, habilitaciones, rotulado y ambiente para la industria alimentaria.'),
  ('blog_page_title', 'Notas para empezar por lo importante.'),
  ('blog_page_intro', 'Información útil para resolver dudas reales sobre habilitaciones, rotulado, importaciones y controles.'),
  ('blog_seo_title', 'Blog | Kaizen'),
  ('blog_seo_description', 'Notas sobre habilitaciones, rotulado, importaciones, calidad e inocuidad para la industria alimentaria.'),
  ('faqs_title', 'Preguntas frecuentes'),
  ('faqs_intro', 'Reunimos las dudas que aparecen con más frecuencia. Si su consulta no está aquí, escríbanos y la revisamos con criterio técnico.'),
  ('faqs_seo_title', 'Preguntas frecuentes | Kaizen'),
  ('faqs_seo_description', 'Respuestas sobre servicios, habilitaciones, registros, rotulado, calidad e inocuidad para la industria alimentaria.');
