-- ============================================================================
-- DATOS SEMILLA INICIALES LIMPIOS - ZED-GINA (TU BODEGA DE CONFIANZA)
-- NOTA: NO se insertan productos, clientes, proveedores ni usuarios de prueba.
-- El primer usuario con rol 'Dueno' se crea en el Asistente Inicial de arranque.
-- ============================================================================

USE z3dgina_smartpos;

-- 1. Secciones / Unidades de Negocio Base (incluye Ferreteria; ampliables desde Admin)
INSERT IGNORE INTO unidades_negocio (id, nombre, activo) VALUES
(1, 'Minimarket', 1),
(2, 'Licoreria', 1),
(3, 'Libreria', 1),
(4, 'Ferreteria', 1);

-- 2. Categorías Base por Sección
INSERT IGNORE INTO categorias (id, unidad_negocio_id, nombre, activo) VALUES
(1, 1, 'Abarrotes', 1),
(2, 1, 'Bebidas', 1),
(3, 1, 'Lácteos', 1),
(4, 1, 'Helados', 1),
(5, 1, 'Golosinas y Snacks', 1),
(6, 2, 'Cervezas y Licores', 1),
(7, 3, 'Útiles Escolares', 1),
(8, 4, 'Ferretería y Herramientas', 1);

-- 3. Correlativos (Serie B001 y F001 en 0)
INSERT IGNORE INTO correlativos (id, tipo_comprobante, serie, ultimo_numero) VALUES
(1, 'Boleta', 'B001', 0),
(2, 'Factura', 'F001', 0);
