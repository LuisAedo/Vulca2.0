import datetime
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from . import models, schemas

# --- CRUD EMPRESA ---

def get_empresa(db: Session, id_empresa: int):
    return db.query(models.Empresa).filter(models.Empresa.id_empresa == id_empresa).first()

def get_empresa_by_rut(db: Session, rut: str):
    return db.query(models.Empresa).filter(models.Empresa.rut == rut).first()

def get_empresas(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Empresa).offset(skip).limit(limit).all()

def create_empresa(db: Session, empresa: schemas.EmpresaCreate):
    db_empresa = models.Empresa(rut=empresa.rut, razon_social=empresa.razon_social)
    db.add(db_empresa)
    db.commit()
    db.refresh(db_empresa)
    return db_empresa

def delete_empresa(db: Session, id_empresa: int):
    db_empresa = get_empresa(db, id_empresa)
    if db_empresa:
        db.delete(db_empresa)
        db.commit()
        return True
    return False

# --- CRUD VEHICULO ---

def get_vehiculo(db: Session, patente: str):
    return db.query(models.Vehiculo).filter(models.Vehiculo.patente == patente).first()

def get_vehiculo_with_empresa(db: Session, patente: str):
    # Retorna el vehículo con los detalles de la empresa vinculada (mediante LEFT JOIN)
    result = db.query(
        models.Vehiculo.patente,
        models.Vehiculo.nombre_chofer,
        models.Vehiculo.id_empresa,
        models.Empresa.razon_social
    ).outerjoin(
        models.Empresa, models.Vehiculo.id_empresa == models.Empresa.id_empresa
    ).filter(
        models.Vehiculo.patente == patente
    ).first()
    return result

def get_vehiculos(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Vehiculo).offset(skip).limit(limit).all()

def create_vehiculo(db: Session, vehiculo: schemas.VehiculoCreate):
    db_vehiculo = models.Vehiculo(
        patente=vehiculo.patente.upper().strip(),
        id_empresa=vehiculo.id_empresa,
        nombre_chofer=vehiculo.nombre_chofer
    )
    db.add(db_vehiculo)
    db.commit()
    db.refresh(db_vehiculo)
    return db_vehiculo

def delete_vehiculo(db: Session, patente: str):
    db_vehiculo = get_vehiculo(db, patente)
    if db_vehiculo:
        db.delete(db_vehiculo)
        db.commit()
        return True
    return False

# --- CRUD ORDEN DE TRABAJO ---

def get_siguiente_numero_orden(db: Session) -> int:
    max_num = db.query(func.max(models.OrdenTrabajo.numero_orden)).scalar()
    if max_num is not None:
        return max_num + 1
    return 1001

def get_orden_trabajo(db: Session, numero_orden: int):
    return db.query(models.OrdenTrabajo).filter(models.OrdenTrabajo.numero_orden == numero_orden).first()

def get_ordenes_trabajo(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.OrdenTrabajo).order_by(models.OrdenTrabajo.numero_orden.desc()).offset(skip).limit(limit).all()

def create_orden_trabajo(db: Session, orden: schemas.OrdenTrabajoCreate):
    # 1. Registrar o actualizar vehículo automáticamente (UPSERT local)
    db_vehiculo = db.query(models.Vehiculo).filter(models.Vehiculo.patente == orden.patente.upper().strip()).first()
    if db_vehiculo:
        if orden.nombre_chofer is not None:
            db_vehiculo.nombre_chofer = orden.nombre_chofer
        db_vehiculo.id_empresa = orden.id_empresa
    else:
        db_vehiculo = models.Vehiculo(
            patente=orden.patente.upper().strip(),
            id_empresa=orden.id_empresa,
            nombre_chofer=orden.nombre_chofer or "N/A"
        )
        db.add(db_vehiculo)
    db.commit()

    # 2. Registrar Orden de Trabajo
    db_orden = models.OrdenTrabajo(
        numero_orden=orden.numero_orden,
        fecha=orden.fecha,
        patente=orden.patente.upper().strip(),
        detalle_servicio=orden.detalle_servicio,
        cantidad=orden.cantidad,
        valor_total=orden.valor_total,
        metodo_pago=orden.metodo_pago
    )
    db.add(db_orden)
    db.commit()
    db.refresh(db_orden)
    return db_orden

def get_cuadratura_caja(db: Session, fecha_dia: str):
    # Suma por métodos de pago
    query_results = db.query(
        models.OrdenTrabajo.metodo_pago,
        func.sum(models.OrdenTrabajo.valor_total).label("total")
    ).filter(
        models.OrdenTrabajo.fecha == fecha_dia
    ).group_by(
        models.OrdenTrabajo.metodo_pago
    ).all()
    
    # Métricas agregadas
    stats = db.query(
        func.count(models.OrdenTrabajo.numero_orden).label("total_ordenes"),
        func.sum(models.OrdenTrabajo.valor_total).label("total_recaudado"),
        func.avg(models.OrdenTrabajo.valor_total).label("promedio_orden")
    ).filter(
        models.OrdenTrabajo.fecha == fecha_dia
    ).first()

    return {
        "metodos_recaudacion": query_results,
        "total_ordenes": stats.total_ordenes or 0,
        "total_recaudado": float(stats.total_recaudado or 0.0),
        "promedio_orden": float(stats.promedio_orden or 0.0)
    }

def get_ordenes_para_exportar(db: Session, id_empresa: int, fecha_inicio: str, fecha_fin: str):
    # Consulta uniendo hechos y dimensiones filtrando por ID_Empresa y rango de fechas
    query_results = db.query(
        models.OrdenTrabajo.numero_orden,
        models.OrdenTrabajo.fecha,
        models.OrdenTrabajo.patente,
        models.OrdenTrabajo.detalle_servicio,
        models.OrdenTrabajo.cantidad,
        models.OrdenTrabajo.valor_total,
        models.OrdenTrabajo.metodo_pago,
        models.Vehiculo.nombre_chofer,
        models.Empresa.razon_social,
        models.Empresa.rut
    ).join(
        models.Vehiculo, models.OrdenTrabajo.patente == models.Vehiculo.patente
    ).join(
        models.Empresa, models.Vehiculo.id_empresa == models.Empresa.id_empresa
    ).filter(
        and_(
            models.Empresa.id_empresa == id_empresa,
            models.OrdenTrabajo.fecha >= fecha_inicio,
            models.OrdenTrabajo.fecha <= fecha_fin
        )
    ).order_by(
        models.OrdenTrabajo.fecha.asc(),
        models.OrdenTrabajo.numero_orden.asc()
    ).all()

    return query_results

def get_historico_caja(db: Session, dias: int = 7):
    # Retorna la recaudación total de los últimos 'dias' días
    hoy = datetime.datetime.now().date()
    resultados = []
    for i in range(dias):
        fecha_eval = hoy - datetime.timedelta(days=i)
        fecha_str = fecha_eval.strftime("%Y-%m-%d")
        total = db.query(func.sum(models.OrdenTrabajo.valor_total)).filter(models.OrdenTrabajo.fecha == fecha_str).scalar() or 0.0
        resultados.append({
            "fecha": fecha_str,
            "total": float(total)
        })
    # Devolver ordenados cronológicamente (más antiguo al más reciente)
    resultados.reverse()
    return resultados
