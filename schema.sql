-- Script de inicialización de Base de Datos para Vulca 2.0

-- Tabla de Dimensión de Empresas
CREATE TABLE IF NOT EXISTS Dim_Empresas (
    ID_Empresa INTEGER PRIMARY KEY AUTOINCREMENT, -- En PostgreSQL cambiar a SERIAL
    RUT TEXT UNIQUE NOT NULL,
    Razon_Social TEXT NOT NULL
);

-- Tabla de Dimensión de Vehículos
CREATE TABLE IF NOT EXISTS Dim_Vehiculos (
    Patente TEXT PRIMARY KEY,
    ID_Empresa INTEGER NOT NULL,
    Nombre_Chofer TEXT NOT NULL,
    FOREIGN KEY (ID_Empresa) REFERENCES Dim_Empresas(ID_Empresa) ON DELETE CASCADE
);

-- Tabla de Hechos de Órdenes de Trabajo
CREATE TABLE IF NOT EXISTS Fact_OrdenesTrabajo (
    Numero_Orden INTEGER PRIMARY KEY AUTOINCREMENT, -- En PostgreSQL cambiar a SERIAL
    Fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    Patente TEXT NOT NULL,
    Detalle_Servicio TEXT NOT NULL,
    Cantidad INTEGER NOT NULL DEFAULT 1,
    Valor_Total DECIMAL(12, 2) NOT NULL,
    Metodo_Pago TEXT NOT NULL, -- 'Efectivo', 'Transferencia', 'Tarjeta', 'Crédito Empresa'
    FOREIGN KEY (Patente) REFERENCES Dim_Vehiculos(Patente) ON DELETE RESTRICT
);
