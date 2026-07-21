import os

class Settings:
    # Base de datos (SQLite por defecto para desarrollo, modificable para PostgreSQL/MySQL)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./vulcanizacion.db")
    
    # Configuración de CORS
    ALLOWED_ORIGINS: list[str] = ["*"]
    
    # Precios por defecto para servicios de acceso rápido (en CLP o pesos según región)
    PRECIO_PARCHE: float = float(os.getenv("PRECIO_PARCHE", "8000.0"))
    PRECIO_BALANCEO: float = float(os.getenv("PRECIO_BALANCEO", "6000.0"))
    PRECIO_CAMBIO: float = float(os.getenv("PRECIO_CAMBIO", "5000.0"))

settings = Settings()
