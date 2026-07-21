import os
import sys

# Agregar el directorio raíz del backend al path para poder importar
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import engine, Base

def clean_database():
    print("Limpiando base de datos...")
    
    # Resolver ruta absoluta al archivo db en la raíz del proyecto
    scratch_dir = os.path.dirname(os.path.abspath(__file__)) # backend/scratch
    backend_dir = os.path.dirname(scratch_dir) # backend
    root_dir = os.path.dirname(backend_dir) # root (vulca 2.0)
    
    db_paths = [
        os.path.join(root_dir, "vulcanizacion.db"),
        os.path.join(backend_dir, "vulcanizacion.db")
    ]
    
    for db_path in db_paths:
        if os.path.exists(db_path):
            try:
                os.remove(db_path)
                print(f"Archivo de base de datos {db_path} eliminado.")
            except Exception as e:
                print(f"No se pudo eliminar el archivo {db_path}: {e}")
            
    # Recrear tablas vacías
    print("Recreando tablas vacías...")
    Base.metadata.create_all(bind=engine)
    print("Base de datos completamente limpia y lista para su uso.")

if __name__ == "__main__":
    clean_database()
