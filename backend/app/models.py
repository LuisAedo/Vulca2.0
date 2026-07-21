import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Numeric, Text
from sqlalchemy.orm import relationship
from .database import Base

class Empresa(Base):
    __tablename__ = "Dim_Empresas"

    id_empresa = Column("ID_Empresa", Integer, primary_key=True, index=True, autoincrement=True)
    rut = Column("RUT", String(20), unique=True, nullable=False, index=True)
    razon_social = Column("Razon_Social", String(150), nullable=False)

    # Relación uno-a-muchos con vehículos
    vehiculos = relationship("Vehiculo", back_populates="empresa", cascade="all, delete-orphan")

class Vehiculo(Base):
    __tablename__ = "Dim_Vehiculos"

    patente = Column("Patente", String(15), primary_key=True, index=True)
    id_empresa = Column("ID_Empresa", Integer, ForeignKey("Dim_Empresas.ID_Empresa", ondelete="SET NULL"), nullable=True)
    nombre_chofer = Column("Nombre_Chofer", String(100), nullable=True)

    # Relaciones
    empresa = relationship("Empresa", back_populates="vehiculos")
    ordenes = relationship("OrdenTrabajo", back_populates="vehiculo")

class OrdenTrabajo(Base):
    __tablename__ = "Fact_OrdenesTrabajo"

    numero_orden = Column("Numero_Orden", Integer, primary_key=True, index=True)
    fecha = Column("Fecha", String(15), nullable=False, index=True) # Almacenado como 'YYYY-MM-DD'
    patente = Column("Patente", String(15), ForeignKey("Dim_Vehiculos.Patente", ondelete="RESTRICT"), nullable=False)
    detalle_servicio = Column("Detalle_Servicio", Text, nullable=False)
    cantidad = Column("Cantidad", Integer, default=1, nullable=False)
    valor_total = Column("Valor_Total", Numeric(12, 2), nullable=False)
    metodo_pago = Column("Metodo_Pago", String(50), nullable=False) # 'Efectivo', 'Transferencia', 'Tarjeta', 'Crédito Empresa'

    # Relaciones
    vehiculo = relationship("Vehiculo", back_populates="ordenes")
