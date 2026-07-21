from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List

# --- EMPRESA ---
class EmpresaBase(BaseModel):
    rut: str = Field(..., max_length=20, description="RUT de la empresa")
    razon_social: str = Field(..., max_length=150, description="Razón Social de la empresa")

class EmpresaCreate(EmpresaBase):
    pass

class Empresa(EmpresaBase):
    id_empresa: int

    class Config:
        from_attributes = True

# --- VEHICULO ---
class VehiculoBase(BaseModel):
    patente: str = Field(..., max_length=15, description="Patente del vehículo")
    id_empresa: Optional[int] = Field(None, description="ID de la empresa asociada (opcional)")
    nombre_chofer: Optional[str] = Field(None, max_length=100, description="Nombre del chofer (opcional)")

class VehiculoCreate(VehiculoBase):
    pass

class Vehiculo(VehiculoBase):
    class Config:
        from_attributes = True

# Autocompletado del vehículo con info de la empresa
class VehiculoAutocompletado(BaseModel):
    patente: str
    nombre_chofer: Optional[str] = None
    id_empresa: Optional[int] = None
    razon_social: Optional[str] = None

    class Config:
        from_attributes = True

# --- ORDEN DE TRABAJO ---
class OrdenTrabajoBase(BaseModel):
    numero_orden: int = Field(..., description="Número de orden manual o secuencial")
    fecha: str = Field(..., description="Fecha de la orden (YYYY-MM-DD)")
    patente: str = Field(..., max_length=15)
    detalle_servicio: str
    cantidad: int = Field(1, ge=1)
    valor_total: float = Field(..., ge=0)
    metodo_pago: str = Field("Efectivo", description="Efectivo, Transferencia, Tarjeta o Crédito Empresa")

class OrdenTrabajoCreate(OrdenTrabajoBase):
    # Campos opcionales para guardar o actualizar el vehículo al crear la orden
    id_empresa: Optional[int] = None
    nombre_chofer: Optional[Optional[str]] = None

class OrdenTrabajo(OrdenTrabajoBase):
    class Config:
        from_attributes = True

class OrdenTrabajoDetalle(BaseModel):
    numero_orden: int
    fecha: str
    patente: str
    detalle_servicio: str
    cantidad: int
    valor_total: float
    metodo_pago: str
    nombre_chofer: Optional[str] = None
    razon_social: Optional[str] = None
    rut_empresa: Optional[str] = None

    class Config:
        from_attributes = True

# --- CAJA / CUADRATURA ---
class MetodoPagoResumen(BaseModel):
    metodo_pago: str
    total: float

class CuadraturaCaja(BaseModel):
    fecha: str
    total_recaudado: float
    total_ordenes: int
    promedio_orden: float
    detalles: List[MetodoPagoResumen]

