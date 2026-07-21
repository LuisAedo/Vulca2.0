import os
from typing import List
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import datetime

from .database import engine, Base, get_db
from .config import settings
from . import crud, schemas, models, excel_generator

# Crear las tablas en la base de datos si no existen (útil para SQLite en desarrollo)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Vulca 2.0 API",
    description="Backend para la gestión ágil de vulcanización y exportación de estados de pago",
    version="1.0.0"
)

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- ENDPOINTS CONFIGURACIÓN ---

@app.get("/api/config/servicios", response_model=dict)
def obtener_servicios_predeterminados():
    """
    Retorna los precios predeterminados de los servicios rápidos configurados en el servidor.
    """
    return {
        "Parche": settings.PRECIO_PARCHE,
        "Balanceo": settings.PRECIO_BALANCEO,
        "Cambio": settings.PRECIO_CAMBIO
    }

# --- ENDPOINTS EMPRESAS ---

@app.post("/api/empresas", response_model=schemas.Empresa, status_code=201)
def crear_empresa(empresa: schemas.EmpresaCreate, db: Session = Depends(get_db)):
    db_empresa = crud.get_empresa_by_rut(db, rut=empresa.rut)
    if db_empresa:
        raise HTTPException(status_code=400, detail="Ya existe una empresa registrada con ese RUT")
    return crud.create_empresa(db=db, empresa=empresa)

@app.get("/api/empresas", response_model=List[schemas.Empresa])
def listar_empresas(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_empresas(db=db, skip=skip, limit=limit)

@app.get("/api/empresas/{id_empresa}", response_model=schemas.Empresa)
def obtener_empresa(id_empresa: int, db: Session = Depends(get_db)):
    db_empresa = crud.get_empresa(db, id_empresa=id_empresa)
    if not db_empresa:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")
    return db_empresa

@app.delete("/api/empresas/{id_empresa}")
def eliminar_empresa(id_empresa: int, db: Session = Depends(get_db)):
    exito = crud.delete_empresa(db, id_empresa=id_empresa)
    if not exito:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")
    return {"detail": "Empresa eliminada correctamente"}

# --- ENDPOINTS VEHÍCULOS ---

@app.post("/api/vehiculos", response_model=schemas.Vehiculo, status_code=201)
def crear_vehiculo(vehiculo: schemas.VehiculoCreate, db: Session = Depends(get_db)):
    db_vehiculo = crud.get_vehiculo(db, patente=vehiculo.patente.upper().strip())
    if db_vehiculo:
        raise HTTPException(status_code=400, detail="Ya existe un vehículo registrado con esa patente")
    # Verificar si la empresa asociada existe
    db_empresa = crud.get_empresa(db, id_empresa=vehiculo.id_empresa)
    if not db_empresa:
        raise HTTPException(status_code=404, detail="La empresa asociada no existe")
    return crud.create_vehiculo(db=db, vehiculo=vehiculo)

@app.get("/api/vehiculos", response_model=List[schemas.Vehiculo])
def listar_vehiculos(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_vehiculos(db=db, skip=skip, limit=limit)

@app.get("/api/vehiculos/{patente}", response_model=schemas.VehiculoAutocompletado)
def obtener_vehiculo_autocompletado(patente: str, db: Session = Depends(get_db)):
    """
    Busca un vehículo por su patente y retorna su chofer e información de la empresa vinculada.
    Se utiliza para el autocompletado en el taller.
    """
    result = crud.get_vehiculo_with_empresa(db, patente=patente.upper().strip())
    if not result:
        raise HTTPException(status_code=404, detail="Vehículo no registrado")
    # Retornar mapeado al esquema de respuesta
    return {
        "patente": result.patente,
        "nombre_chofer": result.nombre_chofer,
        "id_empresa": result.id_empresa,
        "razon_social": result.razon_social
    }

@app.delete("/api/vehiculos/{patente}")
def eliminar_vehiculo(patente: str, db: Session = Depends(get_db)):
    exito = crud.delete_vehiculo(db, patente=patente.upper().strip())
    if not exito:
        raise HTTPException(status_code=404, detail="Vehículo no encontrado")
    return {"detail": "Vehículo eliminado correctamente"}

# --- ENDPOINTS ÓRDENES DE TRABAJO ---

@app.get("/api/ordenes/siguiente")
def obtener_siguiente_numero_orden(db: Session = Depends(get_db)):
    """
    Retorna el siguiente número correlativo disponible para una orden de trabajo.
    """
    num = crud.get_siguiente_numero_orden(db)
    return {"siguiente_numero_orden": num}

@app.post("/api/ordenes", response_model=schemas.OrdenTrabajo, status_code=201)
def crear_orden_trabajo(orden: schemas.OrdenTrabajoCreate, db: Session = Depends(get_db)):
    # Nota: Ya no se exige pre-registro de la patente. El crud crea o actualiza
    # automáticamente el vehículo con la empresa y chofer ingresados.
    return crud.create_orden_trabajo(db=db, orden=orden)

@app.get("/api/ordenes", response_model=List[schemas.OrdenTrabajo])
def listar_ordenes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_ordenes_trabajo(db=db, skip=skip, limit=limit)

# --- ENDPOINTS CAJA (CUADRATURA DIARIA) ---

@app.get("/api/caja/cuadratura", response_model=schemas.CuadraturaCaja)
def cuadratura_diaria(fecha: str = Query(None, description="Fecha en formato YYYY-MM-DD"), db: Session = Depends(get_db)):
    """
    Retorna la cuadratura de caja diaria. Agrupa el total facturado por método de pago.
    Por defecto consulta el día actual.
    """
    if not fecha:
        fecha = datetime.datetime.now().strftime("%Y-%m-%d")
        
    resultado_crud = crud.get_cuadratura_caja(db, fecha_dia=fecha)
    
    detalles = []
    
    # Mapear resultados a esquemas
    metodos_existentes = {r.metodo_pago: float(r.total) for r in resultado_crud["metodos_recaudacion"]}
    metodos_esperados = ["Efectivo", "Transferencia", "Tarjeta", "Crédito Empresa"]
    
    for met in metodos_esperados:
        total_metodo = metodos_existentes.get(met, 0.0)
        detalles.append(schemas.MetodoPagoResumen(metodo_pago=met, total=total_metodo))
        
    return schemas.CuadraturaCaja(
        fecha=fecha,
        total_recaudado=resultado_crud["total_recaudado"],
        total_ordenes=resultado_crud["total_ordenes"],
        promedio_orden=resultado_crud["promedio_orden"],
        detalles=detalles
    )

# --- ENDPOINTS ADMINISTRACIÓN (EXPORTACIÓN EXCEL) ---

@app.get("/api/admin/previsualizar")
def previsualizar_exportacion(
    id_empresa: int = Query(..., description="ID de la empresa"),
    fecha_inicio: str = Query(..., description="Fecha de inicio (YYYY-MM-DD)"),
    fecha_fin: str = Query(..., description="Fecha de fin (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """
    Retorna la cantidad y monto total de órdenes que serían exportadas en un rango de fechas.
    """
    ordenes = crud.get_ordenes_para_exportar(db, id_empresa=id_empresa, fecha_inicio=fecha_inicio, fecha_fin=fecha_fin)
    total_ordenes = len(ordenes)
    monto_total = sum(float(o.valor_total) for o in ordenes)
    return {
        "total_ordenes": total_ordenes,
        "monto_total": monto_total
    }

@app.get("/api/admin/exportar")
def exportar_estado_pago(
    id_empresa: int = Query(..., description="ID de la empresa"),
    fecha_inicio: str = Query(..., description="Fecha de inicio (YYYY-MM-DD)"),
    fecha_fin: str = Query(..., description="Fecha de fin (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """
    Genera y descarga un archivo Excel (.xlsx) estructurado con el estado de pago del período
    seleccionado para una empresa.
    """
    # 1. Obtener información de la empresa
    db_empresa = crud.get_empresa(db, id_empresa=id_empresa)
    if not db_empresa:
        raise HTTPException(status_code=404, detail="La empresa seleccionada no existe")
        
    # 2. Obtener órdenes asociadas
    ordenes = crud.get_ordenes_para_exportar(db, id_empresa=id_empresa, fecha_inicio=fecha_inicio, fecha_fin=fecha_fin)
    if not ordenes:
        raise HTTPException(status_code=400, detail="No se encontraron órdenes de trabajo en el rango de fechas")
    
    # 3. Generar Excel en memoria
    excel_buffer = excel_generator.generar_excel_estado_pago(
        razon_social=db_empresa.razon_social,
        rut=db_empresa.rut,
        fecha_inicio=fecha_inicio,
        fecha_fin=fecha_fin,
        ordenes=ordenes
    )
    
    # 4. Configurar el nombre del archivo de descarga
    razon_limpia = db_empresa.razon_social.replace(' ', '_').replace('.', '')
    filename = f"EstadoPago_{razon_limpia}_{fecha_inicio}_al_{fecha_fin}.xlsx"
    
    # 5. Retornar StreamingResponse
    headers = {
        'Content-Disposition': f'attachment; filename="{filename}"'
    }
    return StreamingResponse(
        excel_buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers
    )

@app.get("/api/caja/historico")
def obtener_historico_caja(dias: int = Query(7, ge=1, le=30), db: Session = Depends(get_db)):
    """
    Retorna la recaudación total histórica de los últimos 'dias' días.
    """
    return crud.get_historico_caja(db, dias=dias)

# --- SERVIR FRONTEND ---
# Resolvemos el path absoluto del directorio de frontend
app_dir = os.path.dirname(os.path.abspath(__file__)) # /backend/app
project_dir = os.path.dirname(os.path.dirname(app_dir)) # / (vulca-2.0)
frontend_dir = os.path.join(project_dir, "frontend")

# Asegurar que el directorio frontend exista para evitar errores al montar
if not os.path.exists(frontend_dir):
    os.makedirs(frontend_dir, exist_ok=True)

# Montar frontend como archivos estáticos
app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
