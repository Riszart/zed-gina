-- ============================================================================
-- ESQUEMA FÍSICO COMPLETO (21 TABLAS) - Z3DGINA SMARTPOS & WEB (MYSQL 8.4 LTS)
-- Minimarket Z3dGina (Huaycán, Ate Vitarte, Lima, Perú)
-- Motor: InnoDB | Charset: utf8mb4 | Normalización: 3FN
-- ============================================================================

CREATE DATABASE IF NOT EXISTS z3dgina_smartpos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE z3dgina_smartpos;

-- 1. usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NULL,
    pin VARCHAR(255) NULL,
    rol ENUM('Dueno','Administrador','Cajero') NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_by INT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_usr_creator FOREIGN KEY (created_by) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. unidades_negocio
CREATE TABLE IF NOT EXISTS unidades_negocio (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL UNIQUE,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. categorias
CREATE TABLE IF NOT EXISTS categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    unidad_negocio_id INT NOT NULL,
    nombre VARCHAR(60) NOT NULL UNIQUE,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_cat_unid FOREIGN KEY (unidad_negocio_id) REFERENCES unidades_negocio(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. productos
CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo_barras VARCHAR(50) NULL UNIQUE,
    nombre VARCHAR(120) NOT NULL,
    id_categoria INT NOT NULL,
    tipo_unidad ENUM('Unidad','Kilogramo') NOT NULL DEFAULT 'Unidad',
    precio_costo DECIMAL(10,2) NOT NULL,
    precio_venta DECIMAL(10,2) NOT NULL,
    stock DECIMAL(10,3) NOT NULL DEFAULT 0.000,
    stock_minimo DECIMAL(10,3) NOT NULL DEFAULT 3.000,
    fecha_vencimiento DATE NULL,
    imagen_url VARCHAR(500) NULL,
    visible_web TINYINT(1) NOT NULL DEFAULT 1,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_prod_nombre (nombre),
    INDEX idx_prod_stock (stock),
    INDEX idx_prod_venc (fecha_vencimiento),
    CONSTRAINT fk_prod_cat FOREIGN KEY (id_categoria) REFERENCES categorias(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. producto_presentaciones
CREATE TABLE IF NOT EXISTS producto_presentaciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    nombre_presentacion VARCHAR(60) NOT NULL,
    factor_unidades DECIMAL(10,3) NOT NULL DEFAULT 1.000,
    precio_venta DECIMAL(10,2) NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_pres_prod FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. producto_lotes
CREATE TABLE IF NOT EXISTS producto_lotes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    codigo_lote VARCHAR(60) NULL,
    cantidad_inicial DECIMAL(10,3) NOT NULL,
    cantidad_disponible DECIMAL(10,3) NOT NULL,
    fecha_vencimiento DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_lote_prod FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. ofertas
CREATE TABLE IF NOT EXISTS ofertas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    creado_por INT NOT NULL,
    titulo VARCHAR(120) NOT NULL,
    motivo ENUM('VENCIMIENTO','TEMPORADA','MAYORISTA') NOT NULL,
    cantidad_minima DECIMAL(10,3) NOT NULL DEFAULT 1.000,
    precio_oferta DECIMAL(10,2) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_of_prod FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE RESTRICT,
    CONSTRAINT fk_of_user FOREIGN KEY (creado_por) REFERENCES usuarios(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. clientes
CREATE TABLE IF NOT EXISTS clientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    documento VARCHAR(15) NULL UNIQUE,
    nombre_completo VARCHAR(120) NOT NULL,
    telefono VARCHAR(20) NULL,
    direccion VARCHAR(200) NULL,
    limite_credito DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    saldo_deuda DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    apto_credito TINYINT(1) NOT NULL DEFAULT 1,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. turnos_caja
CREATE TABLE IF NOT EXISTS turnos_caja (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    fecha_apertura DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_cierre DATETIME NULL,
    monto_inicial DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_efectivo_esp DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_digital_esp DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    monto_efectivo_contado DECIMAL(10,2) NULL,
    diferencia DECIMAL(10,2) NULL,
    estado ENUM('Abierto','Cerrado') NOT NULL DEFAULT 'Abierto',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_turno_usr FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. correlativos
CREATE TABLE IF NOT EXISTS correlativos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo_comprobante ENUM('Boleta','Factura') NOT NULL UNIQUE,
    serie VARCHAR(10) NOT NULL,
    ultimo_numero INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. ventas
CREATE TABLE IF NOT EXISTS ventas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_turno INT NOT NULL,
    numero_boleta VARCHAR(20) NOT NULL UNIQUE,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(10,2) NOT NULL,
    igv DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL,
    metodo_pago ENUM('Efectivo','Billetera Digital','Crédito','Mixto') NOT NULL,
    estado ENUM('Activa','Anulada') NOT NULL DEFAULT 'Activa',
    motivo_anulacion VARCHAR(150) NULL,
    fecha_anulacion DATETIME NULL,
    id_usuario INT NOT NULL,
    id_cliente INT NULL,
    id_usuario_anula INT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_vta_turno FOREIGN KEY (id_turno) REFERENCES turnos_caja(id) ON DELETE RESTRICT,
    CONSTRAINT fk_vta_usr FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT fk_vta_cli FOREIGN KEY (id_cliente) REFERENCES clientes(id) ON DELETE SET NULL,
    CONSTRAINT fk_vta_anu FOREIGN KEY (id_usuario_anula) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. detalle_ventas
CREATE TABLE IF NOT EXISTS detalle_ventas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_venta INT NOT NULL,
    id_producto INT NOT NULL,
    id_presentacion INT NULL,
    id_oferta INT NULL,
    cantidad DECIMAL(10,3) NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    costo_unitario_momento DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_detv_vta FOREIGN KEY (id_venta) REFERENCES ventas(id) ON DELETE CASCADE,
    CONSTRAINT fk_detv_prod FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE RESTRICT,
    CONSTRAINT fk_detv_pres FOREIGN KEY (id_presentacion) REFERENCES producto_presentaciones(id) ON DELETE SET NULL,
    CONSTRAINT fk_detv_of FOREIGN KEY (id_oferta) REFERENCES ofertas(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. venta_pagos
CREATE TABLE IF NOT EXISTS venta_pagos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_venta INT NOT NULL,
    metodo_pago ENUM('Efectivo','Yape','Plin') NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    monto_recibido DECIMAL(10,2) NULL,
    vuelto DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    verificado_digital TINYINT(1) NOT NULL DEFAULT 0,
    referencia_operacion VARCHAR(60) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_vpago_vta FOREIGN KEY (id_venta) REFERENCES ventas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. abonos_credito
CREATE TABLE IF NOT EXISTS abonos_credito (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    id_venta INT NULL,
    id_turno INT NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    monto DECIMAL(10,2) NOT NULL,
    metodo_pago ENUM('Efectivo','Yape','Plin') NOT NULL,
    id_usuario INT NOT NULL,
    observacion VARCHAR(150) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_ab_cli FOREIGN KEY (id_cliente) REFERENCES clientes(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ab_vta FOREIGN KEY (id_venta) REFERENCES ventas(id) ON DELETE SET NULL,
    CONSTRAINT fk_ab_turno FOREIGN KEY (id_turno) REFERENCES turnos_caja(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ab_usr FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. proveedores
CREATE TABLE IF NOT EXISTS proveedores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre_empresa VARCHAR(100) NOT NULL,
    contacto VARCHAR(100) NULL,
    telefono VARCHAR(20) NULL,
    canal_pedido ENUM('VISITADOR','APP_B2B','MAYORISTA') NOT NULL DEFAULT 'VISITADOR',
    dia_visita_reparto VARCHAR(50) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. compras
CREATE TABLE IF NOT EXISTS compras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero_comprobante VARCHAR(50) NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_entrega DATE NULL,
    metodo_pago ENUM('Efectivo','Billetera Digital','Crédito') NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    id_proveedor INT NOT NULL,
    id_usuario INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_comp_prov FOREIGN KEY (id_proveedor) REFERENCES proveedores(id) ON DELETE RESTRICT,
    CONSTRAINT fk_comp_usr FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. detalle_compras
CREATE TABLE IF NOT EXISTS detalle_compras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_compra INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad DECIMAL(10,3) NOT NULL,
    costo_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_detc_comp FOREIGN KEY (id_compra) REFERENCES compras(id) ON DELETE CASCADE,
    CONSTRAINT fk_detc_prod FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. ajustes_inventario
CREATE TABLE IF NOT EXISTS ajustes_inventario (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    tipo ENUM('Merma','Daño','Vencimiento','Conteo físico','Otro') NOT NULL,
    cantidad DECIMAL(10,3) NOT NULL,
    stock_resultante DECIMAL(10,3) NOT NULL,
    motivo VARCHAR(150) NOT NULL,
    id_usuario INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_aj_prod FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE RESTRICT,
    CONSTRAINT fk_aj_usr FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. pedidos_web
CREATE TABLE IF NOT EXISTS pedidos_web (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo_pedido VARCHAR(20) NOT NULL UNIQUE,
    cliente_nombre VARCHAR(120) NOT NULL,
    cliente_telefono VARCHAR(20) NOT NULL,
    cliente_direccion VARCHAR(200) NULL,
    modalidad_entrega ENUM('RECOJO_TIENDA','ENTREGA_LOCAL') NOT NULL DEFAULT 'RECOJO_TIENDA',
    metodo_pago_previsto ENUM('AL_RECOGER','YAPE_CASA') NOT NULL DEFAULT 'AL_RECOGER',
    total DECIMAL(10,2) NOT NULL,
    pago_verificado TINYINT(1) NOT NULL DEFAULT 0,
    verificado_por INT NULL,
    estado ENUM('PENDIENTE','LISTO_RECOJO','PAGADO_Y_ENTREGADO','CON_FALTANTE_LOCAL','CANCELADO') NOT NULL DEFAULT 'PENDIENTE',
    fecha_pedido DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_pweb_usr FOREIGN KEY (verificado_por) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. pedido_web_detalles
CREATE TABLE IF NOT EXISTS pedido_web_detalles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido_web INT NOT NULL,
    id_producto INT NOT NULL,
    id_presentacion INT NULL,
    cantidad DECIMAL(10,3) NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    disponible_local TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_detw_pweb FOREIGN KEY (id_pedido_web) REFERENCES pedidos_web(id) ON DELETE CASCADE,
    CONSTRAINT fk_detw_prod FOREIGN KEY (id_producto) REFERENCES productos(id) ON DELETE RESTRICT,
    CONSTRAINT fk_detw_pres FOREIGN KEY (id_presentacion) REFERENCES producto_presentaciones(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. log_auditoria (Solo inserción - Inmutable)
CREATE TABLE IF NOT EXISTS log_auditoria (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario INT NULL,
    tabla VARCHAR(40) NOT NULL,
    id_registro INT NULL,
    accion ENUM('INSERT','UPDATE','DELETE') NOT NULL,
    campo VARCHAR(50) NULL,
    valor_anterior JSON NULL,
    valor_nuevo JSON NULL,
    descripcion VARCHAR(255) NULL,
    INDEX idx_aud_fecha (fecha_hora),
    INDEX idx_aud_tabla_reg (tabla, id_registro),
    CONSTRAINT fk_aud_usr FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
