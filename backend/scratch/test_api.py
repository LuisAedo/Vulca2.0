import os
import sys
import datetime

# Agregar el directorio raíz del backend al path para poder importar
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal
from app import crud, excel_generator

def test_queries_and_excel():
    db = SessionLocal()
    try:
        # 1. Probar autocompletado
        print("--- Probando Autocompletado de Patente ---")
        patente = "AABB11"
        res_auto = crud.get_vehiculo_with_empresa(db, patente)
        if res_auto:
            print(f"Patente: {res_auto.patente}")
            print(f"Chofer: {res_auto.nombre_chofer}")
            print(f"ID Empresa: {res_auto.id_empresa}")
            print(f"Razon Social: {res_auto.razon_social}")
        else:
            print(f"No se encontró vehículo con patente {patente}")
            
        # 2. Probar Cuadratura de Caja de Hoy
        print("\n--- Probando Cuadratura de Caja ---")
        hoy = datetime.datetime.now().date()
        caja_res = crud.get_cuadratura_caja(db, hoy)
        total_caja = 0
        for item in caja_res:
            print(f"Método Pago: {item.metodo_pago} | Total: ${item.total:,.0f}")
            total_caja += item.total
        print(f"Gran Total Caja Hoy: ${total_caja:,.0f}")
        
        # 3. Probar Reporte de Excel
        print("\n--- Probando Generación de Excel ---")
        # ID 1 es "Transportes Ruta 5 Lda." (por el script de seed)
        empresa_id = 1
        empresa = crud.get_empresa(db, empresa_id)
        if not empresa:
            print(f"Error: No se encontró la empresa con ID {empresa_id}")
            return
            
        # Obtener órdenes de Julio de 2026
        ordenes = crud.get_ordenes_por_empresa_y_mes(db, id_empresa=empresa_id, mes=7, anio=2026)
        print(f"Total órdenes encontradas para {empresa.razon_social} en Julio 2026: {len(ordenes)}")
        
        # Generar excel en memoria
        excel_buf = excel_generator.generar_excel_estado_pago(
            razon_social=empresa.razon_social,
            rut=empresa.rut,
            mes=7,
            anio=2026,
            ordenes=ordenes
        )
        
        # Guardar en disco para verificación manual
        output_dir = os.path.dirname(os.path.abspath(__file__))
        output_path = os.path.join(output_dir, "test_estado_pago.xlsx")
        with open(output_path, "wb") as f:
            f.write(excel_buf.getbuffer())
        
        print(f"Archivo Excel generado con éxito en: {output_path}")
        print("¡Verificación completada!")
        
    finally:
        db.close()

if __name__ == "__main__":
    test_queries_and_excel()
