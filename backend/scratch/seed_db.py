import os
import sys
import datetime
from sqlalchemy.orm import Session

# Agregar el directorio raíz del backend al path para poder importar
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import engine, SessionLocal, Base
from app import models

def seed():
    print("Inicializando base de datos...")
    Base.metadata.create_all(bind=engine)
    
    db: Session = SessionLocal()
    try:
        # Limpiar datos existentes
        print("Limpiando tablas...")
        db.query(models.OrdenTrabajo).delete()
        db.query(models.Vehiculo).delete()
        db.query(models.Empresa).delete()
        db.commit()
        
        # 1. Crear Empresas
        print("Insertando empresas...")
        empresa1 = models.Empresa(rut="76.543.210-K", razon_social="Transportes Ruta 5 Lda.")
        empresa2 = models.Empresa(rut="78.910.111-2", razon_social="Constructora El Arrayán S.A.")
        db.add_all([empresa1, empresa2])
        db.commit()
        
        # 2. Crear Vehículos (Algunos con empresa, otros Particular)
        print("Insertando vehículos...")
        v1 = models.Vehiculo(patente="AABB11", id_empresa=empresa1.id_empresa, nombre_chofer="Pedro Gómez")
        v2 = models.Vehiculo(patente="CCDD22", id_empresa=empresa1.id_empresa, nombre_chofer="Juan Pérez")
        v3 = models.Vehiculo(patente="EEFF33", id_empresa=empresa2.id_empresa, nombre_chofer="Carlos Muñoz")
        v_particular = models.Vehiculo(patente="XYZ999", id_empresa=None, nombre_chofer="Particular")
        db.add_all([v1, v2, v3, v_particular])
        db.commit()
        
        # 3. Crear Órdenes de Trabajo con número manual y fecha string 'YYYY-MM-DD'
        print("Insertando órdenes de trabajo...")
        
        hoy_str = datetime.datetime.now().strftime("%Y-%m-%d")
        
        ordenes = [
            # Órdenes para Transportes Ruta 5
            models.OrdenTrabajo(
                numero_orden=1001,
                patente="AABB11",
                detalle_servicio="Parche Neumático Delantero Derecho",
                cantidad=1,
                valor_total=8000.0,
                metodo_pago="Crédito Empresa",
                fecha="2026-07-05"
            ),
            models.OrdenTrabajo(
                numero_orden=1002,
                patente="AABB11",
                detalle_servicio="Balanceo Ruedas Delanteras",
                cantidad=2,
                valor_total=12000.0,
                metodo_pago="Crédito Empresa",
                fecha="2026-07-05"
            ),
            models.OrdenTrabajo(
                numero_orden=1003,
                patente="CCDD22",
                detalle_servicio="Cambio Neumático Trasero Izquierdo",
                cantidad=1,
                valor_total=5000.0,
                metodo_pago="Crédito Empresa",
                fecha="2026-07-10"
            ),
            models.OrdenTrabajo(
                numero_orden=1004,
                patente="CCDD22",
                detalle_servicio="Parche y Balanceo x1",
                cantidad=1,
                valor_total=14000.0,
                metodo_pago="Transferencia",
                fecha="2026-07-15"
            ),
            
            # Órdenes para Constructora El Arrayán
            models.OrdenTrabajo(
                numero_orden=1005,
                patente="EEFF33",
                detalle_servicio="Parche Camión Tolva",
                cantidad=1,
                valor_total=25000.0,
                metodo_pago="Crédito Empresa",
                fecha="2026-07-08"
            ),
            models.OrdenTrabajo(
                numero_orden=1006,
                patente="EEFF33",
                detalle_servicio="Cambio de Válvula y Aire",
                cantidad=2,
                valor_total=10000.0,
                metodo_pago="Efectivo",
                fecha="2026-07-18"
            ),
            
            # Órdenes para Particular
            models.OrdenTrabajo(
                numero_orden=1007,
                patente="XYZ999",
                detalle_servicio="Parche de Neumático Particular",
                cantidad=1,
                valor_total=8000.0,
                metodo_pago="Efectivo",
                fecha=hoy_str
            ),
            
            # Órdenes con la fecha de hoy para probar la cuadratura de caja
            models.OrdenTrabajo(
                numero_orden=1008,
                patente="AABB11",
                detalle_servicio="Parche de Neumático (Caja Hoy)",
                cantidad=1,
                valor_total=8000.0,
                metodo_pago="Efectivo",
                fecha=hoy_str
            ),
            models.OrdenTrabajo(
                numero_orden=1009,
                patente="CCDD22",
                detalle_servicio="Balanceo Rueda (Caja Hoy)",
                cantidad=1,
                valor_total=6000.0,
                metodo_pago="Tarjeta",
                fecha=hoy_str
            ),
            models.OrdenTrabajo(
                numero_orden=1010,
                patente="EEFF33",
                detalle_servicio="Cambio de Neumático (Caja Hoy)",
                cantidad=1,
                valor_total=5000.0,
                metodo_pago="Transferencia",
                fecha=hoy_str
            )
        ]
        
        db.add_all(ordenes)
        db.commit()
        print("Base de datos sembrada con éxito.")
        
    except Exception as e:
        db.rollback()
        print(f"Error al sembrar la base de datos: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed()
