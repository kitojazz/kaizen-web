-- Diciembre 2026: completa el contenido de los servicios MGAP y MSP y corrige
-- el destacado de LATU/SIGLA que todavía atribuía los vehículos a MGAP.
-- Migración no destructiva: solo completa campos vacíos y corrige valores puntuales.

-- 1. MGAP: contenido, destacados y preguntas frecuentes.
UPDATE services
SET content = 'La habilitación de locales y el registro de productos ante el MGAP tienen requisitos propios según el tipo de establecimiento y de producto. Revisamos el encuadre antes de presentar para evitar observaciones.\n\n## Qué incluye\n\n- Revisión de los requisitos aplicables al local y al producto.\n- Ordenamiento de la documentación y del expediente técnico.\n- Presentación y seguimiento de la gestión ante el MGAP.\n- Coordinación con las demás habilitaciones y registros de la empresa.\n\n## Cómo lo abordamos\n\nDefinimos primero qué corresponde habilitar o registrar y con qué documentación. Después acompañamos la presentación y el seguimiento, para que el trámite avance con la información completa desde el inicio.',
    highlights = '[{"title":"Encuadre previo","description":"Requisitos según el tipo de local y de producto."},{"title":"Expediente ordenado","description":"Documentación revisada antes de presentar."},{"title":"Seguimiento","description":"Acompañamiento hasta la resolución del trámite."}]'
WHERE id = 'service-mgap'
  AND (content IS NULL OR CHAR_LENGTH(TRIM(content)) = 0);

INSERT IGNORE INTO faqs (id, service_id, question, answer, sort_order) VALUES
  (
    'faq-mgap-1',
    'service-mgap',
    '¿Qué se puede gestionar ante el MGAP?',
    'La habilitación de locales y el registro de productos que correspondan según el tipo de establecimiento y de producto. Revisamos cada caso para definir el alcance.',
    1
  ),
  (
    'faq-mgap-2',
    'service-mgap',
    '¿La habilitación de vehículos se tramita ante el MGAP?',
    'La habilitación de vehículos para transporte de alimentos se gestiona mediante RUNAEV.',
    2
  );

-- 2. MSP: contenido, destacados y preguntas frecuentes.
UPDATE services
SET content = 'Las gestiones ante el Ministerio de Salud Pública (MSP) suelen requerir documentación técnica del producto y del establecimiento. Acompañamos la revisión previa y el seguimiento para que la presentación llegue completa.\n\n## Qué incluye\n\n- Revisión de los requisitos aplicables a cada gestión.\n- Ordenamiento de la documentación técnica y de respaldo.\n- Presentación y seguimiento ante el MSP.\n- Coordinación con los registros y habilitaciones relacionadas.\n\n## Cómo lo abordamos\n\nPartimos de la situación actual de la empresa y del producto para definir qué corresponde presentar. Luego acompañamos el circuito administrativo y las respuestas a las observaciones que puedan surgir.',
    highlights = '[{"title":"Requisitos claros","description":"Qué corresponde presentar en cada caso."},{"title":"Documentación técnica","description":"Expediente ordenado y consistente."},{"title":"Acompañamiento","description":"Seguimiento de la gestión y de las observaciones."}]'
WHERE id = 'service-msp'
  AND (content IS NULL OR CHAR_LENGTH(TRIM(content)) = 0);

INSERT IGNORE INTO faqs (id, service_id, question, answer, sort_order) VALUES
  (
    'faq-msp-1',
    'service-msp',
    '¿Qué gestiones se realizan ante el MSP?',
    'Acompañamos las gestiones ante el Ministerio de Salud Pública que correspondan al producto o al establecimiento, revisando los requisitos y la documentación aplicable.',
    1
  ),
  (
    'faq-msp-2',
    'service-msp',
    '¿Cómo se coordina con otros registros?',
    'Cuando la gestión se relaciona con registros o habilitaciones de otros organismos, coordinamos las presentaciones para que la información sea consistente.',
    2
  );

-- 3. LATU y SIGLA: la habilitación de vehículos se gestiona mediante RUNAEV,
--    por lo que se retira ese destacado y esas palabras clave.
UPDATE services
SET highlights = '[{"title":"LATU / SIGLA","description":"Revisión, presentación y seguimiento de cada gestión."},{"title":"Documentación en orden","description":"Evitamos observaciones por expedientes incompletos."},{"title":"Coordinación","description":"Integramos la gestión con el resto de las habilitaciones."}]'
WHERE id = 'service-latu-sigla-vehiculos'
  AND highlights LIKE '%Vehículos%'
  AND highlights LIKE '%MGAP%';

UPDATE services
SET keywords = 'latu sigla importacion exportacion ensayos certificacion'
WHERE id = 'service-latu-sigla-vehiculos'
  AND keywords LIKE '%vehiculos%mgap%';
