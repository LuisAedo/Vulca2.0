/**
 * Cliente API para Vulca 2.0
 * Se comunica con el backend de FastAPI usando la misma URL de origen.
 */
const API = {
    baseUrl: '', // Al estar integrados, usamos rutas relativas

    // --- CONFIGURACIÓN ---
    async getServiciosPredeterminados() {
        try {
            const res = await fetch(`${this.baseUrl}/api/config/servicios`);
            if (!res.ok) throw new Error('Error al obtener servicios configurados');
            return await res.json();
        } catch (error) {
            console.error(error);
            return null;
        }
    },

    // --- EMPRESAS ---
    async getEmpresas() {
        try {
            const res = await fetch(`${this.baseUrl}/api/empresas`);
            if (!res.ok) throw new Error('Error al obtener la lista de empresas');
            return await res.json();
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    async crearEmpresa(rut, razonSocial) {
        try {
            const res = await fetch(`${this.baseUrl}/api/empresas`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rut, razon_social: razonSocial })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || 'Error al crear la empresa');
            return data;
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    async eliminarEmpresa(idEmpresa) {
        try {
            const res = await fetch(`${this.baseUrl}/api/empresas/${idEmpresa}`, {
                method: 'DELETE'
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || 'Error al eliminar empresa');
            return data;
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    // --- VEHÍCULOS ---
    async getVehiculos() {
        try {
            const res = await fetch(`${this.baseUrl}/api/vehiculos`);
            if (!res.ok) throw new Error('Error al obtener la lista de vehículos');
            return await res.json();
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    async crearVehiculo(patente, idEmpresa, nombreChofer) {
        try {
            const res = await fetch(`${this.baseUrl}/api/vehiculos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    patente: patente.toUpperCase().trim(), 
                    id_empresa: idEmpresa ? parseInt(idEmpresa) : null, 
                    nombre_chofer: nombreChofer || null
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || 'Error al crear el vehículo');
            return data;
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    async buscarVehiculo(patente) {
        // Retorna información detallada del vehículo y su empresa si existe
        try {
            const res = await fetch(`${this.baseUrl}/api/vehiculos/${patente.toUpperCase().trim()}`);
            if (!res.ok) {
                if (res.status === 404) return null;
                throw new Error('Error al buscar la patente');
            }
            return await res.json();
        } catch (error) {
            console.error(error);
            return null;
        }
    },

    async eliminarVehiculo(patente) {
        try {
            const res = await fetch(`${this.baseUrl}/api/vehiculos/${patente}`, {
                method: 'DELETE'
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || 'Error al eliminar vehículo');
            return data;
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    // --- ÓRDENES DE TRABAJO ---
    async getSiguienteNumeroOrden() {
        try {
            const res = await fetch(`${this.baseUrl}/api/ordenes/siguiente`);
            if (!res.ok) throw new Error('Error al obtener el número de orden correlativo');
            const data = await res.json();
            return data.siguiente_numero_orden;
        } catch (error) {
            console.error(error);
            return 1001; // fallback
        }
    },

    async crearOrden(numeroOrden, fecha, patente, detalleServicio, cantidad, valorTotal, metodoPago, idEmpresa, nombreChofer) {
        try {
            const res = await fetch(`${this.baseUrl}/api/ordenes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    numero_orden: parseInt(numeroOrden),
                    fecha: fecha,
                    patente: patente.toUpperCase().trim(),
                    detalle_servicio: detalleServicio,
                    cantidad: parseInt(cantidad),
                    valor_total: parseFloat(valorTotal),
                    metodo_pago: metodoPago,
                    id_empresa: idEmpresa ? parseInt(idEmpresa) : null,
                    nombre_chofer: nombreChofer || null
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || 'Error al guardar la orden de trabajo');
            return data;
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    async getOrdenes() {
        try {
            const res = await fetch(`${this.baseUrl}/api/ordenes`);
            if (!res.ok) throw new Error('Error al listar las órdenes de trabajo');
            return await res.json();
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    // --- CAJA (CUADRATURA DIARIA) ---
    async getCuadraturaCaja(fecha = '') {
        try {
            let url = `${this.baseUrl}/api/caja/cuadratura`;
            if (fecha) {
                url += `?fecha=${fecha}`;
            }
            const res = await fetch(url);
            if (!res.ok) throw new Error('Error al consultar cuadratura de caja');
            return await res.json();
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    async getHistoricoCaja(dias = 7) {
        try {
            const res = await fetch(`${this.baseUrl}/api/caja/historico?dias=${dias}`);
            if (!res.ok) throw new Error('Error al obtener histórico de caja');
            return await res.json();
        } catch (error) {
            console.error(error);
            return [];
        }
    },

    // --- ADMINISTRACIÓN ---
    async previsualizarExportar(idEmpresa, fechaInicio, fechaFin) {
        try {
            const res = await fetch(`${this.baseUrl}/api/admin/previsualizar?id_empresa=${idEmpresa}&fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`);
            if (!res.ok) throw new Error('Error al consultar órdenes para exportar');
            return await res.json();
        } catch (error) {
            console.error(error);
            throw error;
        }
    },

    obtenerExcelDownloadUrl(idEmpresa, fechaInicio, fechaFin) {
        return `${this.baseUrl}/api/admin/exportar?id_empresa=${idEmpresa}&fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`;
    }
};
