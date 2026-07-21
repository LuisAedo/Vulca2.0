// --- VARIABLES DE ESTADO GLOBAL ---
let activeAdminSubTab = 'empresas';

// --- INICIALIZACIÓN ---
document.addEventListener('DOMContentLoaded', () => {
    // Inicializar iconos de Lucide
    lucide.createIcons();
    
    // Configurar fechas por defecto (YYYY-MM-DD locales)
    const hoyStr = obtenerFechaLocalHoy();
    document.getElementById('input-fecha').value = hoyStr;
    document.getElementById('caja-fecha-filtro').value = hoyStr;
    
    // Primer día del mes para exportación por defecto
    const primerDiaMes = hoyStr.substring(0, 8) + '01';
    document.getElementById('export-f-inicio').value = primerDiaMes;
    document.getElementById('export-f-fin').value = hoyStr;
    
    // Configurar listeners generales y del login
    configurarListeners();
    configurarLoginListener();

    // Validar Sesión Activa
    verificarSesionAlIniciar();
});

// --- HELPER FECHA LOCAL YYYY-MM-DD ---
function obtenerFechaLocalHoy() {
    const d = new Date();
    const offset = d.getTimezoneOffset();
    const localDate = new Date(d.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
}

// --- CONTROL DE VISIBILIDAD SEGÚN ACCESO ---
function toggleVistasAcceso(mostrarApp) {
    const loginContainer = document.getElementById('login-container');

    if (mostrarApp) {
        document.body.classList.remove('logged-out');
        if (loginContainer) loginContainer.classList.add('hidden');
    } else {
        document.body.classList.add('logged-out');
        if (loginContainer) loginContainer.classList.remove('hidden');
    }
}

// --- VERIFICACIÓN DE SESIÓN AL INICIAR ---
function verificarSesionAlIniciar() {
    const sesionActiva = localStorage.getItem('vulca_logged_in_persistent');

    if (sesionActiva === 'true') {
        toggleVistasAcceso(true);
        // Cargar todos los datos iniciales
        cargarDatosDeAplicacion();
    } else {
        toggleVistasAcceso(false);
    }
}

// --- CARGAR DATOS INICIALES DE APLICACIÓN ---
function cargarDatosDeAplicacion() {
    cargarSiguienteNumeroOrden();
    cargarEmpresasDropdowns();
    recargarDatosCaja();
    recargarServiciosRecientes();
}

// --- CERRAR SESIÓN ---
function cerrarSesion() {
    localStorage.removeItem('vulca_logged_in_persistent');
    toggleVistasAcceso(false);
    document.getElementById('login-pass').value = '';
    showToast('Sesión cerrada correctamente', 'info');
}

// --- CONFIGURAR ESCUCHADOR LOGIN ---
function configurarLoginListener() {
    const formLogin = document.getElementById('form-login');
    formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = document.getElementById('login-user').value.trim();
        const pass = document.getElementById('login-pass').value;
        const keepSession = document.getElementById('login-keep-session').checked;

        // Validar credenciales fijas solicitadas
        if (user === 'Admin' && pass === 'Papita180.') {
            if (keepSession) {
                localStorage.setItem('vulca_logged_in_persistent', 'true');
            } else {
                localStorage.removeItem('vulca_logged_in_persistent');
            }
            
            toggleVistasAcceso(true);
            showToast('¡Sesión iniciada con éxito! Bienvenido a Vulca 2.0', 'success');
            
            // Cargar datos
            cargarDatosDeAplicacion();
        } else {
            showToast('Usuario o contraseña incorrectos. Inténtelo de nuevo.', 'error');
            document.getElementById('login-pass').value = '';
        }
    });
}

// --- CARGAR NÚMERO DE ORDEN CORRELATIVO ---
async function cargarSiguienteNumeroOrden() {
    try {
        const siguiente = await API.getSiguienteNumeroOrden();
        document.getElementById('input-num-orden').value = siguiente;
    } catch (err) {
        document.getElementById('input-num-orden').value = 1001;
    }
}

// --- LISTENERS ---
function configurarListeners() {
    // Autocompletado de Patente
    const inputPatente = document.getElementById('input-patente');
    let debounceTimer;
    inputPatente.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const val = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        
        // Formatear visualmente con un guión si corresponde (patentes chilenas 4 letras 2 números o 2 letras 4 números)
        if (val.length === 6) {
            if (isNaN(val.slice(0, 2)) && isNaN(val.slice(2, 4)) && !isNaN(val.slice(4, 6))) {
                e.target.value = val.slice(0, 4) + '-' + val.slice(4, 6);
            } else if (isNaN(val.slice(0, 2)) && !isNaN(val.slice(2, 6))) {
                e.target.value = val.slice(0, 2) + '-' + val.slice(2, 6);
            }
        }

        const patenteLimpia = e.target.value.replace('-', '').trim();
        const statusText = document.getElementById('text-status-patente');
        
        if (patenteLimpia.length >= 4) {
            statusText.textContent = 'Buscando patente...';
            statusText.className = 'block text-[10px] font-semibold mt-1 text-zinc-400';
            mostrarIconoPatente('loader');
            
            debounceTimer = setTimeout(() => {
                buscarPatenteAutocomplete(patenteLimpia);
            }, 300);
        } else {
            statusText.textContent = '';
            mostrarIconoPatente('default');
        }
    });

    // Envío del Formulario de Registro de Orden de Trabajo
    document.getElementById('form-orden').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const numOrden = document.getElementById('input-num-orden').value;
        const fecha = document.getElementById('input-fecha').value;
        const patente = document.getElementById('input-patente').value.replace('-', '').trim();
        const chofer = document.getElementById('input-chofer').value.trim();
        const idEmpresa = document.getElementById('combo-empresa').value;
        const detalle = document.getElementById('input-detalle').value;
        const cantidad = document.getElementById('input-cantidad').value;
        const total = document.getElementById('input-total').value;
        const metodoPago = document.getElementById('input-metodopago').value;

        if (!patente) {
            showToast('Debe ingresar la patente del vehículo', 'error');
            return;
        }

        try {
            await API.crearOrden(
                numOrden, 
                fecha, 
                patente, 
                detalle, 
                cantidad, 
                total, 
                metodoPago, 
                idEmpresa || null, 
                chofer || null
            );
            showToast(`Órden N° ${numOrden} guardada exitosamente`, 'success');
            
            // Reiniciar Formulario
            limpiarFormularioCompleto(true);
            
            // Recargar datos en las distintas vistas
            recargarDatosCaja();
            recargarServiciosRecientes();
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    // Modal Crear Empresa Submit
    document.getElementById('form-empresa').addEventListener('submit', async (e) => {
        e.preventDefault();
        const rut = document.getElementById('empresa-rut').value.trim();
        const razon = document.getElementById('empresa-razon').value.trim();

        try {
            await API.crearEmpresa(rut, razon);
            showToast('Empresa creada exitosamente', 'success');
            closeAddEmpresaModal();
            document.getElementById('form-empresa').reset();
            
            // Recargar listados
            await cargarEmpresasDropdowns();
            if (activeAdminSubTab === 'empresas') {
                listarEmpresasTab();
            }
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    // Modal Crear Vehículo Submit
    document.getElementById('form-vehiculo').addEventListener('submit', async (e) => {
        e.preventDefault();
        const patente = document.getElementById('vehiculo-patente').value.replace('-', '').trim();
        const idEmpresa = document.getElementById('vehiculo-empresa').value;
        const chofer = document.getElementById('vehiculo-chofer').value.trim();

        try {
            await API.crearVehiculo(patente, idEmpresa, chofer);
            showToast('Vehículo registrado exitosamente', 'success');
            closeAddVehiculoModal();
            document.getElementById('form-vehiculo').reset();
            
            // Recargar listado en Admin
            if (activeAdminSubTab === 'vehiculos') {
                listarVehiculosTab();
            }
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
}

// --- ICONO DE ESTADO PATENTE ---
function mostrarIconoPatente(status) {
    const iconContainer = document.getElementById('patente-status-icon');
    iconContainer.innerHTML = '';
    
    if (status === 'loader') {
        iconContainer.innerHTML = `<svg class="animate-spin h-4 w-4 text-vulca-500" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>`;
    } else if (status === 'success') {
        iconContainer.innerHTML = `<i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-500"></i>`;
        lucide.createIcons();
    } else if (status === 'info') {
        iconContainer.innerHTML = `<i data-lucide="info" class="w-4 h-4 text-sky-500"></i>`;
        lucide.createIcons();
    }
}

// --- BUSCAR VEHICULO (AUTOCOMPLETE) ---
async function buscarPatenteAutocomplete(patente) {
    const vehiculo = await API.buscarVehiculo(patente);
    const statusText = document.getElementById('text-status-patente');
    
    if (vehiculo) {
        mostrarIconoPatente('success');
        statusText.textContent = '✓ Patente registrada (Autocompletado activado)';
        statusText.className = 'block text-[10px] font-semibold mt-1 text-emerald-500';
        
        if (vehiculo.nombre_chofer && vehiculo.nombre_chofer !== 'N/A') {
            document.getElementById('input-chofer').value = vehiculo.nombre_chofer;
        }

        if (vehiculo.id_empresa) {
            document.getElementById('combo-empresa').value = vehiculo.id_empresa;
        } else {
            document.getElementById('combo-empresa').value = '';
        }
    } else {
        mostrarIconoPatente('info');
        statusText.textContent = 'ℹ Patente nueva (se registrará automáticamente)';
        statusText.className = 'block text-[10px] font-semibold mt-1 text-sky-500';
    }
}

// --- LIMPIAR FORMULARIO COMPLETAMENTE ---
function limpiarFormularioCompleto(guardadoExitoso = false) {
    document.getElementById('input-patente').value = '';
    document.getElementById('input-chofer').value = '';
    document.getElementById('input-detalle').value = '';
    document.getElementById('input-cantidad').value = '1';
    document.getElementById('input-total').value = '';
    document.getElementById('combo-empresa').value = '';
    document.getElementById('text-status-patente').textContent = '';
    
    mostrarIconoPatente('default');
    seleccionarMetodoPago('Efectivo');
    
    document.getElementById('input-fecha').value = obtenerFechaLocalHoy();
    cargarSiguienteNumeroOrden();
}

// --- CONTROL DE CANTIDAD ---
function modificarCantidad(delta) {
    const inputCant = document.getElementById('input-cantidad');
    let val = parseInt(inputCant.value) || 1;
    val += delta;
    if (val < 1) val = 1;
    inputCant.value = val;
}

// --- SELECCIONAR METODO PAGO ---
function seleccionarMetodoPago(metodo) {
    document.getElementById('input-metodopago').value = metodo;
    
    const btns = document.querySelectorAll('.pay-btn');
    btns.forEach(btn => {
        btn.classList.remove('border-vulca-500', 'text-vulca-500');
        btn.classList.add('border-bordercolor', 'text-zinc-400');
        btn.querySelector('span').className = 'font-semibold';
    });

    let activeId = 'pay-Efectivo';
    if (metodo === 'Transferencia') activeId = 'pay-Transferencia';
    if (metodo === 'Tarjeta') activeId = 'pay-Tarjeta';
    if (metodo === 'Crédito Empresa') activeId = 'pay-Credito';

    const activeBtn = document.getElementById(activeId);
    activeBtn.classList.remove('border-bordercolor', 'text-zinc-400');
    activeBtn.classList.add('border-vulca-500', 'text-vulca-500');
    activeBtn.querySelector('span').className = 'font-bold';
}

// --- CARGAR SERVICIOS RECIENTES ---
async function recargarServiciosRecientes() {
    try {
        const ordenes = await API.getOrdenes();
        const container = document.getElementById('taller-recientes-container');
        container.innerHTML = '';

        const hoy = obtenerFechaLocalHoy();
        const ordsHoy = ordenes.filter(o => o.fecha === hoy).reverse().slice(0, 10);

        if (ordsHoy.length === 0) {
            container.innerHTML = `<div class="text-center py-8 text-zinc-600 text-xs italic">Ningún servicio registrado hoy.</div>`;
            return;
        }

        ordsHoy.forEach(o => {
            const itemHTML = `
                <div class="bg-zinc-900/60 border border-bordercolor/80 p-3 rounded-xl space-y-1 hover:border-vulca-500/30 transition-all flex flex-col justify-between">
                    <div class="flex items-center justify-between">
                        <span class="font-extrabold text-white text-xs">Orden #${o.numero_orden}</span>
                        <span class="px-2 py-0.5 rounded-full bg-zinc-800 text-vulca-400 font-bold text-[9px] tracking-wider uppercase">${o.patente}</span>
                    </div>
                    <p class="text-zinc-300 text-xs line-clamp-1">${o.detalle_servicio}</p>
                    <div class="flex items-center justify-between text-[10px] pt-1 text-zinc-500 font-semibold border-t border-bordercolor/20">
                        <span>Cant: ${o.cantidad} | ${o.metodo_pago}</span>
                        <span class="font-extrabold text-white">$${o.valor_total.toLocaleString('es-CL')}</span>
                    </div>
                </div>
            `;
            container.insertAdjacentHTML('beforeend', itemHTML);
        });
    } catch (error) {
        console.error('Error al cargar servicios recientes', error);
    }
}

// --- COBRANZA / CAJA RECARGA ---
async function recargarDatosCaja() {
    const fecha = document.getElementById('caja-fecha-filtro').value;
    if (!fecha) return;

    try {
        const data = await API.getCuadraturaCaja(fecha);
        
        document.getElementById('stat-total-recaudado').textContent = `$${data.total_recaudado.toLocaleString('es-CL')}`;
        document.getElementById('stat-total-ordenes').textContent = data.total_ordenes.toString();
        document.getElementById('stat-ticket-promedio').textContent = `$${Math.round(data.promedio_orden).toLocaleString('es-CL')}`;

        let totalEfectivo = 0;
        let totalBanco = 0;
        let totalCredito = 0;

        let countParche = 0;
        let countBalanceo = 0;
        let countCambio = 0;
        let countOtros = 0;

        const desgloseContainer = document.getElementById('caja-desglose-container');
        desgloseContainer.innerHTML = '';

        const iconMapping = {
            "Efectivo": "banknote",
            "Transferencia": "send",
            "Tarjeta": "credit-card",
            "Crédito Empresa": "building"
        };
        const colorMapping = {
            "Efectivo": "text-emerald-500 bg-emerald-500/10",
            "Transferencia": "text-sky-500 bg-sky-500/10",
            "Tarjeta": "text-indigo-500 bg-indigo-500/10",
            "Crédito Empresa": "text-amber-500 bg-amber-500/10"
        };

        data.detalles.forEach(d => {
            const pct = data.total_recaudado > 0 ? (d.total / data.total_recaudado) * 100 : 0;
            
            if (d.metodo_pago === 'Efectivo') {
                totalEfectivo += d.total;
            } else if (d.metodo_pago === 'Tarjeta' || d.metodo_pago === 'Transferencia') {
                totalBanco += d.total;
            } else if (d.metodo_pago === 'Crédito Empresa') {
                totalCredito += d.total;
            }

            const itemHTML = `
                <div class="bg-zinc-900/40 border border-bordercolor/60 rounded-xl p-3 space-y-1.5 flex flex-col justify-between">
                    <div class="flex items-center justify-between text-xs">
                        <div class="flex items-center space-x-1.5">
                            <span class="w-6 h-6 rounded-md flex items-center justify-center ${colorMapping[d.metodo_pago] || 'text-zinc-400 bg-zinc-800'}">
                                <i data-lucide="${iconMapping[d.metodo_pago] || 'coins'}" class="w-3.5 h-3.5"></i>
                            </span>
                            <span class="font-bold text-white text-[11px]">${d.metodo_pago}</span>
                        </div>
                        <span class="font-bold text-zinc-300 text-[11px]">$${d.total.toLocaleString('es-CL')}</span>
                    </div>
                    <div class="w-full h-1 bg-zinc-950 rounded-full overflow-hidden">
                        <div class="h-full bg-gradient-to-r from-vulca-500 to-amber-500" style="width: ${pct}%"></div>
                    </div>
                </div>
            `;
            desgloseContainer.insertAdjacentHTML('beforeend', itemHTML);
        });

        document.getElementById('caja-stat-efectivo').textContent = `$${totalEfectivo.toLocaleString('es-CL')}`;
        document.getElementById('caja-stat-banco').textContent = `$${totalBanco.toLocaleString('es-CL')}`;
        document.getElementById('caja-stat-credito').textContent = `$${totalCredito.toLocaleString('es-CL')}`;

        const ordenes = await API.getOrdenes();
        const tbody = document.getElementById('caja-table-body');
        tbody.innerHTML = '';

        const ordsFiltradas = ordenes.filter(o => o.fecha === fecha);

        if (ordsFiltradas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-zinc-500 italic">No hay órdenes registradas para esta fecha.</td></tr>`;
        } else {
            const empresas = await API.getEmpresas();
            const vehiculos = await API.getVehiculos();
            
            const empresaMap = {};
            empresas.forEach(e => { empresaMap[e.id_empresa] = e.razon_social; });

            const vehiculoMap = {};
            vehiculos.forEach(v => {
                vehiculoMap[v.patente] = {
                    chofer: v.nombre_chofer,
                    empresa: empresaMap[v.id_empresa] || 'Particular'
                };
            });

            ordsFiltradas.forEach((o, i) => {
                const bgClass = i % 2 === 0 ? 'bg-zinc-900/60' : 'bg-zinc-900/10';
                const relInfo = vehiculoMap[o.patente] || { chofer: 'N/A', empresa: 'Particular' };
                const valorFmt = `$${o.valor_total.toLocaleString('es-CL')}`;

                const det = o.detalle_servicio.toLowerCase();
                if (det.includes('parche')) {
                    countParche += o.cantidad;
                } else if (det.includes('balanceo')) {
                    countBalanceo += o.cantidad;
                } else if (det.includes('cambio')) {
                    countCambio += o.cantidad;
                } else {
                    countOtros += o.cantidad;
                }

                const tr = `
                    <tr class="${bgClass} hover:bg-zinc-900/80 transition-colors">
                        <td class="py-2.5 px-3 text-center font-bold text-white">${o.numero_orden}</td>
                        <td class="py-2.5 px-3 text-center font-semibold text-vulca-400 tracking-wider">${o.patente}</td>
                        <td class="py-2.5 px-3 text-zinc-300 font-medium">${relInfo.empresa}</td>
                        <td class="py-2.5 px-3 text-zinc-400">${relInfo.chofer || 'N/A'}</td>
                        <td class="py-2.5 px-3 text-zinc-300">${o.detalle_servicio}</td>
                        <td class="py-2.5 px-3 text-center font-bold text-white">${o.cantidad}</td>
                        <td class="py-2.5 px-3 text-right font-extrabold text-white">${valorFmt}</td>
                    </tr>
                `;
                tbody.insertAdjacentHTML('beforeend', tr);
            });
        }

        document.getElementById('caja-count-parche').textContent = countParche.toString();
        document.getElementById('caja-count-balanceo').textContent = countBalanceo.toString();
        document.getElementById('caja-count-cambio').textContent = countCambio.toString();
        document.getElementById('caja-count-otros').textContent = countOtros.toString();

        await recargarGraficoHistorico();

        lucide.createIcons();
    } catch (error) {
        showToast('Error al recargar ingresos de caja', 'error');
    }
}

// --- RENDERIZAR GRÁFICO HISTÓRICO DE BARRAS PURE CSS ---
async function recargarGraficoHistorico() {
    try {
        const data = await API.getHistoricoCaja(7);
        const graphContainer = document.getElementById('historico-grafico-barras');
        const legendContainer = document.getElementById('historico-grafico-leyenda');
        
        graphContainer.innerHTML = '';
        legendContainer.innerHTML = '';

        if (!data || data.length === 0) {
            graphContainer.innerHTML = '<div class="w-full text-center text-zinc-600 text-xs italic">Sin datos</div>';
            return;
        }

        const maxVal = Math.max(...data.map(d => d.total), 1000);

        data.forEach(d => {
            const pct = (d.total / maxVal) * 100;
            const fechaParts = d.fecha.split('-');
            const dia = fechaParts[2];
            const mesesStr = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
            const mesIdx = parseInt(fechaParts[1]) - 1;
            const leyVal = `${dia} ${mesesStr[mesIdx]}`;

            const barHTML = `
                <div class="flex-1 flex flex-col justify-end items-center h-full group relative cursor-pointer">
                    <span class="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 bg-zinc-950 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded border border-bordercolor/80 pointer-events-none transition-opacity shadow-xl z-10 whitespace-nowrap">
                        $${d.total.toLocaleString('es-CL')}
                    </span>
                    <div class="w-full rounded-t bg-gradient-to-t from-vulca-600 to-amber-500 hover:from-vulca-500 hover:to-amber-400 transition-all" 
                         style="height: ${Math.max(pct, 4)}%"></div>
                </div>
            `;
            graphContainer.insertAdjacentHTML('beforeend', barHTML);
            legendContainer.insertAdjacentHTML('beforeend', `<span class="flex-1 text-center truncate">${leyVal}</span>`);
        });

    } catch (err) {
        console.error('Error al renderizar gráfico de barras histórico', err);
    }
}

function cajaSetFechaHoy() {
    const hoyStr = obtenerFechaLocalHoy();
    document.getElementById('caja-fecha-filtro').value = hoyStr;
    recargarDatosCaja();
}

// --- ADMIN PANEL EXPORTACIÓN CONSULTA ---
async function consultarOrdenesExportar() {
    const idEmpresa = document.getElementById('export-empresa').value;
    const fInicio = document.getElementById('export-f-inicio').value.trim();
    const fFin = document.getElementById('export-f-fin').value.trim();

    if (!idEmpresa) {
        showToast('Debe seleccionar una empresa cliente', 'error');
        return;
    }
    if (!fInicio || !fFin) {
        showToast('Ingrese las fechas de inicio y fin', 'error');
        return;
    }

    try {
        const data = await API.previsualizarExportar(idEmpresa, fInicio, fFin);
        
        document.getElementById('prev-total-ordenes').textContent = `Órdenes a exportar: ${data.total_ordenes}`;
        document.getElementById('prev-monto-total').textContent = `Monto Total: $${data.monto_total.toLocaleString('es-CL')}`;

        const btnGen = document.getElementById('btn-generar-excel');
        
        if (data.total_ordenes > 0) {
            btnGen.disabled = false;
            btnGen.className = "w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white cursor-pointer font-bold rounded-xl flex items-center justify-center space-x-2 transition-all shadow-md";
            showToast(`✓ Se encontraron ${data.total_ordenes} órdenes para exportar.`, 'success');
        } else {
            btnGen.disabled = true;
            btnGen.className = "w-full py-3 bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed font-bold rounded-xl flex items-center justify-center space-x-2 transition-all shadow-md";
            showToast('ℹ No se encontraron órdenes en el rango seleccionado.', 'info');
        }
    } catch (err) {
        showToast('Error al consultar datos de facturación', 'error');
    }
}

function ejecutarDescargaExcel() {
    const idEmpresa = document.getElementById('export-empresa').value;
    const fInicio = document.getElementById('export-f-inicio').value.trim();
    const fFin = document.getElementById('export-f-fin').value.trim();

    const downloadUrl = API.obtenerExcelDownloadUrl(idEmpresa, fInicio, fFin);
    
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Generando planilla de facturación Excel...', 'success');
}

// --- ADMIN PANEL SUB TABS ---
function switchAdminSubTab(subTab) {
    activeAdminSubTab = subTab;
    document.getElementById('subtab-empresas').className = subTab === 'empresas' 
        ? "flex-1 py-3 text-center text-xs font-bold text-vulca-500 border-b-2 border-vulca-500 uppercase tracking-wider transition-all"
        : "flex-1 py-3 text-center text-xs font-bold text-zinc-500 border-b-2 border-transparent uppercase tracking-wider transition-all";

    document.getElementById('subtab-vehiculos').className = subTab === 'vehiculos'
        ? "flex-1 py-3 text-center text-xs font-bold text-vulca-500 border-b-2 border-vulca-500 uppercase tracking-wider transition-all"
        : "flex-1 py-3 text-center text-xs font-bold text-zinc-500 border-b-2 border-transparent uppercase tracking-wider transition-all";

    if (subTab === 'empresas') {
        document.getElementById('crud-empresas-container').classList.remove('hidden');
        document.getElementById('crud-vehiculos-container').classList.add('hidden');
        listarEmpresasTab();
    } else {
        document.getElementById('crud-empresas-container').classList.add('hidden');
        document.getElementById('crud-vehiculos-container').classList.remove('hidden');
        listarVehiculosTab();
    }
}

// --- CARGAR DROPDOWNS ---
async function cargarEmpresasDropdowns() {
    try {
        const empresas = await API.getEmpresas();
        
        const selTaller = document.getElementById('combo-empresa');
        selTaller.innerHTML = '<option value="">-- Particular / Sin Empresa --</option>';
        
        const selExport = document.getElementById('export-empresa');
        selExport.innerHTML = '<option value="">Seleccione una empresa...</option>';
        
        const selModalVeh = document.getElementById('vehiculo-empresa');
        selModalVeh.innerHTML = '<option value="">Seleccione empresa...</option>';

        empresas.forEach(emp => {
            const itemHTML = `<option value="${emp.id_empresa}">${emp.razon_social} (${emp.rut})</option>`;
            selTaller.insertAdjacentHTML('beforeend', itemHTML);
            selExport.insertAdjacentHTML('beforeend', itemHTML);
            selModalVeh.insertAdjacentHTML('beforeend', `<option value="${emp.id_empresa}">${emp.razon_social}</option>`);
        });
    } catch (error) {
        console.error('Error al poblar listados de empresas', error);
    }
}

// --- CRUD LISTAR TABLAS ---
async function listarEmpresasTab() {
    const tbody = document.getElementById('tbl-empresas-body');
    tbody.innerHTML = '<tr><td colspan="3" class="text-center py-4 text-zinc-500">Cargando empresas...</td></tr>';
    
    try {
        const empresas = await API.getEmpresas();
        tbody.innerHTML = '';
        
        if (empresas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center py-4 text-zinc-500">No hay empresas registradas.</td></tr>';
            return;
        }

        empresas.forEach(emp => {
            const tr = `
                <tr class="hover:bg-zinc-900/30 border-b border-bordercolor/10">
                    <td class="py-2.5 px-3 font-semibold text-white">${emp.rut}</td>
                    <td class="py-2.5 px-3 text-zinc-300">${emp.razon_social}</td>
                    <td class="py-2.5 px-3 text-right">
                        <button onclick="eliminarEmpresaClick(${emp.id_empresa}, '${emp.razon_social}')"
                            class="p-1 hover:bg-red-500/10 text-zinc-500 hover:text-red-400 rounded transition-colors">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </td>
                </tr>
            `;
            tbody.insertAdjacentHTML('beforeend', tr);
        });
        
        lucide.createIcons();
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center py-4 text-red-500">Error al cargar listado.</td></tr>';
    }
}

async function listarVehiculosTab() {
    const tbody = document.getElementById('tbl-vehiculos-body');
    tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-zinc-500">Cargando vehículos...</td></tr>';

    try {
        const vehiculos = await API.getVehiculos();
        const empresas = await API.getEmpresas();
        
        const empresaMap = {};
        empresas.forEach(e => { empresaMap[e.id_empresa] = e.razon_social; });

        tbody.innerHTML = '';

        if (vehiculos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-zinc-500">No hay vehículos registrados.</td></tr>';
            return;
        }

        vehiculos.forEach(veh => {
            const p = veh.patente;
            const fmtPatente = p.length === 6 ? p.slice(0, 4) + '-' + p.slice(4, 6) : p;
            const razon = empresaMap[veh.id_empresa] || 'Particular';

            const tr = `
                <tr class="hover:bg-zinc-900/30 border-b border-bordercolor/10">
                    <td class="py-2.5 px-3 font-bold text-white tracking-wider">${fmtPatente}</td>
                    <td class="py-2.5 px-3 text-zinc-300">${veh.nombre_chofer || 'N/A'}</td>
                    <td class="py-2.5 px-3 text-zinc-400">${razon}</td>
                    <td class="py-2.5 px-3 text-right">
                        <button onclick="eliminarVehiculoClick('${veh.patente}')"
                            class="p-1 hover:bg-red-500/10 text-zinc-500 hover:text-red-400 rounded transition-colors">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </td>
                </tr>
            `;
            tbody.insertAdjacentHTML('beforeend', tr);
        });

        lucide.createIcons();
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-red-500">Error al cargar listado.</td></tr>';
    }
}

// --- ELIMINAR ACCIONES ---
async function eliminarEmpresaClick(id, nombre) {
    if (confirm(`¿Está seguro de eliminar la empresa "${nombre}"? Se borrarán todos sus vehículos asociados de forma permanente.`)) {
        try {
            await API.eliminarEmpresa(id);
            showToast('Empresa eliminada correctamente', 'success');
            cargarEmpresasDropdowns();
            listarEmpresasTab();
        } catch (error) {
            showToast(error.message, 'error');
        }
    }
}

async function eliminarVehiculoClick(patente) {
    if (confirm(`¿Está seguro de eliminar el vehículo patente ${patente}?`)) {
        try {
            await API.eliminarVehiculo(patente);
            showToast('Vehículo eliminado correctamente', 'success');
            listarVehiculosTab();
        } catch (error) {
            showToast(error.message, 'error');
        }
    }
}

// --- MODALES GESTIÓN ---
function openAddEmpresaModal() {
    document.getElementById('modal-empresa').classList.remove('hidden');
}
function closeAddEmpresaModal() {
    document.getElementById('modal-empresa').classList.add('hidden');
}

function openAddVehiculoModal() {
    document.getElementById('modal-vehiculo').classList.remove('hidden');
    cargarEmpresasDropdowns();
}
function closeAddVehiculoModal() {
    document.getElementById('modal-vehiculo').classList.add('hidden');
}

// --- NAVEGACIÓN SPA VISTAS ---
function switchTab(tabName) {
    const views = ['taller', 'caja', 'admin'];
    
    views.forEach(v => {
        const section = document.getElementById(`view-${v}`);
        section.classList.add('hidden');
        section.classList.remove('active');
        
        const navBtn = document.getElementById(`nav-${v}`);
        if (navBtn) {
            navBtn.classList.remove('text-vulca-500');
            navBtn.classList.add('text-zinc-500');
            navBtn.querySelector('span').className = 'text-[10px] font-semibold mt-1 tracking-wide uppercase';
            
            const dot = navBtn.querySelector('span.absolute');
            if (dot) {
                dot.classList.remove('bg-vulca-500');
                dot.classList.add('bg-transparent');
            }
        }

        const deskNavBtn = document.getElementById(`desk-nav-${v}`);
        if (deskNavBtn) {
            deskNavBtn.classList.remove('bg-vulca-500/10', 'text-vulca-500', 'font-bold');
            deskNavBtn.classList.add('text-zinc-400', 'hover:text-white', 'font-semibold');
        }
    });

    const activeSection = document.getElementById(`view-${tabName}`);
    activeSection.classList.remove('hidden');
    
    setTimeout(() => {
        activeSection.classList.add('active');
    }, 50);

    const activeNavBtn = document.getElementById(`nav-${tabName}`);
    if (activeNavBtn) {
        activeNavBtn.classList.remove('text-zinc-500');
        activeNavBtn.classList.add('text-vulca-500');
        activeNavBtn.querySelector('span').className = 'text-[10px] font-bold mt-1 tracking-wide uppercase';
        
        const activeDot = activeNavBtn.querySelector('span.absolute');
        if (activeDot) {
            activeDot.classList.remove('bg-transparent');
            activeDot.classList.add('bg-vulca-500');
        }
    }

    const activeDeskNavBtn = document.getElementById(`desk-nav-${tabName}`);
    if (activeDeskNavBtn) {
        activeDeskNavBtn.classList.remove('text-zinc-400', 'hover:text-white', 'font-semibold');
        activeDeskNavBtn.classList.add('bg-vulca-500/10', 'text-vulca-500', 'font-bold');
    }

    // Cargar datos según la pestaña activa
    if (tabName === 'taller') {
        cargarSiguienteNumeroOrden();
        cargarEmpresasDropdowns();
        recargarServiciosRecientes();
    } else if (tabName === 'caja') {
        recargarDatosCaja();
    } else if (tabName === 'admin') {
        cargarEmpresasDropdowns();
        switchAdminSubTab(activeAdminSubTab);
        
        document.getElementById('prev-total-ordenes').textContent = 'Órdenes a exportar: --';
        document.getElementById('prev-monto-total').textContent = 'Monto Total: --';
        const btnGen = document.getElementById('btn-generar-excel');
        btnGen.disabled = true;
        btnGen.className = "w-full py-3 bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed font-bold rounded-xl flex items-center justify-center space-x-2 transition-all shadow-md";
    }
}

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const id = 'toast_' + Math.random().toString(36).substr(2, 9);
    
    let colors = 'bg-zinc-900 border-zinc-800 text-white';
    let icon = 'info';
    
    if (type === 'success') {
        colors = 'bg-emerald-950/80 border-emerald-800/50 text-emerald-400';
        icon = 'check-circle-2';
    } else if (type === 'error') {
        colors = 'bg-red-950/80 border-red-800/50 text-red-400';
        icon = 'x-circle';
    } else if (type === 'info') {
        colors = 'bg-blue-950/80 border-blue-800/50 text-blue-400';
        icon = 'info';
    }

    const toastHTML = `
        <div id="${id}" class="${colors} border backdrop-blur px-4 py-3 rounded-xl shadow-2xl flex items-center justify-between text-xs font-semibold pointer-events-auto transform translate-y-2 opacity-0 transition-all duration-300">
            <div class="flex items-center space-x-2">
                <i data-lucide="${icon}" class="w-4 h-4 shrink-0"></i>
                <span>${message}</span>
            </div>
            <button onclick="removeToast('${id}')" class="ml-4 text-zinc-500 hover:text-white transition-colors">
                <i data-lucide="x" class="w-3.5 h-3.5"></i>
            </button>
        </div>
    `;

    container.insertAdjacentHTML('beforeend', toastHTML);
    lucide.createIcons();

    setTimeout(() => {
        const toast = document.getElementById(id);
        if (toast) {
            toast.classList.remove('translate-y-2', 'opacity-0');
        }
    }, 50);

    setTimeout(() => {
        removeToast(id);
    }, 4000);
}

function removeToast(id) {
    const toast = document.getElementById(id);
    if (toast) {
        toast.classList.add('translate-y-2', 'opacity-0');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }
}

// --- VINCULACIÓN A WINDOW PARA ACCESO GLOBAL (UI Event Handlers) ---
window.switchTab = switchTab;
window.modificarCantidad = modificarCantidad;
window.seleccionarMetodoPago = seleccionarMetodoPago;
window.limpiarFormularioCompleto = limpiarFormularioCompleto;
window.cajaSetFechaHoy = cajaSetFechaHoy;
window.consultarOrdenesExportar = consultarOrdenesExportar;
window.ejecutarDescargaExcel = ejecutarDescargaExcel;
window.switchAdminSubTab = switchAdminSubTab;
window.eliminarEmpresaClick = eliminarEmpresaClick;
window.eliminarVehiculoClick = eliminarVehiculoClick;
window.openAddEmpresaModal = openAddEmpresaModal;
window.closeAddEmpresaModal = closeAddEmpresaModal;
window.openAddVehiculoModal = openAddVehiculoModal;
window.closeAddVehiculoModal = closeAddVehiculoModal;
window.recargarDatosCaja = recargarDatosCaja;
window.recargarServiciosRecientes = recargarServiciosRecientes;
window.removeToast = removeToast;
window.cerrarSesion = cerrarSesion;
