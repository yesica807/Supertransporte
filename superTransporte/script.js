
/* =============================================
   KIAI TRANSPORTE - Lógica de Sistema Completa
   ============================================= */

// 1. BASE DE DATOS Y ESTADO (PERSISTENCIA)
let db_usuarios = JSON.parse(localStorage.getItem('kiai_users')) || [];

// PERSISTENCIA DE DATOS OPERATIVOS
let VIAJEROS_DATOS = JSON.parse(localStorage.getItem('kiai_viajeros')) || [
    { nombre: "Juan Pérez", cedula: "10203040", celular: "3101234567", destino: "Medellín - Bogotá", valor: 85000 },
    { nombre: "María López", cedula: "52888999", celular: "3159876543", destino: "Cali - Pasto", valor: 62000 }
];

let VEHICULOS_DATOS = JSON.parse(localStorage.getItem('kiai_vehiculos')) || [
    { placa: "SAK315", modelo: "2024", estado: "Autorizado" },
    { placa: "SKL041", modelo: "2022", estado: "Autorizado" }
];

let CONDUCTORES_DATOS = JSON.parse(localStorage.getItem('kiai_conductores')) || [
    { nombre: "Carlos Mario Restrepo", cedula: "1000089212", estado: "Vigente" },
    { nombre: "Andrés Felipe Jaramillo", cedula: "1000101300", estado: "Vigente" }
];

let DESPACHOS_DATOS = JSON.parse(localStorage.getItem('kiai_despachos')) || [];

// NUEVA PERSISTENCIA: HISTORIAL MENSUAL
let HISTORIAL_MENSUAL = JSON.parse(localStorage.getItem('kiai_historial')) || {};

const DATA_SISTEMA = {
    proveedor: "KIAI SAS",
    nit: "901337751",
    pass: "Proveedor15+",
    vigilado_nit: "809006245",
    placas: ["SAK315", "SKL041", "SAK624", "SMR018"],
    conductores: ["1000089212", "1000101300", "1000116622", "1000119750"],
    token: "21bfa0b6-c9ad-4735-930b-fa2ee84a5149"
};

const USUARIO_MAESTRO = { 
    nit: DATA_SISTEMA.nit, 
    pass: DATA_SISTEMA.pass, 
    cel: "3000000000" 
};

// Inicializar usuario maestro si la DB está vacía
if(db_usuarios.length === 0) { 
    db_usuarios.push(USUARIO_MAESTRO); 
    localStorage.setItem('kiai_users', JSON.stringify(db_usuarios)); 
}

// =============================================
// LÓGICA DE CIERRE AUTOMÁTICO (EL "CENTINELA")
// =============================================
const fechaHoy = new Date();
const mesActualKey = `${fechaHoy.getFullYear()}-${(fechaHoy.getMonth() + 1).toString().padStart(2, '0')}`;

function verificarCierreMensualAutomatico() {
    const ultimoMesActivo = localStorage.getItem('kiai_ultimo_mes_activo');

    if (ultimoMesActivo && ultimoMesActivo !== mesActualKey) {
        // Respaldar datos en el historial antes de limpiar
        HISTORIAL_MENSUAL[ultimoMesActivo] = {
            tiquetes: VIAJEROS_DATOS.length,
            vehiculos: VEHICULOS_DATOS.length,
            conductores: CONDUCTORES_DATOS.length
        };
        localStorage.setItem('kiai_historial', JSON.stringify(HISTORIAL_MENSUAL));

        // Limpiar datos operativos para el nuevo mes
        VIAJEROS_DATOS = [];
        VEHICULOS_DATOS = [];
        CONDUCTORES_DATOS = [];
        DESPACHOS_DATOS = [];

        localStorage.setItem('kiai_viajeros', JSON.stringify([]));
        localStorage.setItem('kiai_vehiculos', JSON.stringify([]));
        localStorage.setItem('kiai_conductores', JSON.stringify([]));
        localStorage.setItem('kiai_despachos', JSON.stringify([]));
    }
    localStorage.setItem('kiai_ultimo_mes_activo', mesActualKey);
}
verificarCierreMensualAutomatico();

// 2. INFORMACIÓN DETALLADA DE LOS SUBMÓDULOS
const DETALLES_SUBMODULOS = {
    'Gestión de Pasajeros': {
        descripcion: 'Listado maestro de usuarios que han adquirido tiquetes de viaje.',
        campos: ['Registro Nacional de Pasajeros', 'Validación de Cédula', 'Historial de Ventas'],
        endpoint: '/api/v1/usuarios/tiquetes'
    },
    'Gestión de Despachos': {
        descripcion: 'Emisión y control de manifiestos electrónicos. Token de integración activo.',
        campos: [`Token: ${DATA_SISTEMA.token}`, `NIT Vigilado: ${DATA_SISTEMA.vigilado_nit}`, 'Estado: Conexión Estable'],
        endpoint: '/api/v1/supertransportes/despachos/registrar'
    },
    'Vehículos': {
        descripcion: 'Consulta técnica de flota autorizada en SICOV.',
        campos: DATA_SISTEMA.placas.map(p => `Placa Autorizada: ${p}`),
        endpoint: '/api/v1/supertransportes/vehiculos/consultar'
    },
    'Conductores': {
        descripcion: 'Validación de licencias y seguridad social de personal registrado.',
        campos: DATA_SISTEMA.conductores.map(c => `Cédula: ${c}`),
        endpoint: '/api/v1/supertransportes/conductores/validar'
    },
    'Preventivo': {
        descripcion: 'Registro de mantenimientos programados para la flota.',
        campos: [`Token Mantenimiento: ${DATA_SISTEMA.token}`, 'Protocolo: Alistamiento Diario'],
        endpoint: '/api/v1/supertransportes/mantenimiento/preventivo'
    },
    'Rutas': {
        descripcion: 'Configuración de trayectos nacionales y tiempos estimados.',
        campos: ['Código de Ruta', 'Terminal Origen', 'Terminal Destino'],
        endpoint: '/api/v1/supertransportes/parametricas/rutas'
    },
    'Novedad Tipo 1': {
        descripcion: 'Reportes de inicio de viaje y eventos operativos estándar.',
        campos: ['ID Despacho', 'Observación Operativa'],
        endpoint: '/api/v1/supertransportes/novedades/tipo1'
    },
    'Novedad Tipo 2': {
        descripcion: 'Reporte de contingencias graves: accidentes o fallas mecánicas.',
        campos: ['ID Despacho', 'Causa Contingencia', 'Placa Apoyo'],
        endpoint: '/api/v1/supertransportes/novedades/tipo2'
    },
    'Terminales': {
        descripcion: 'Directorio nacional de terminales de transporte habilitadas.',
        campos: ['Código Ciudad', 'Nombre Terminal'],
        endpoint: '/api/v1/supertransportes/parametricas/terminales'
    }
};

// 3. CONFIGURACIÓN DE MÓDULOS (MENÚ)
const CONFIG_MENU = [
    { id: 'inicio', nombre: 'Inicio', icono: 'ph-house', sub: [{ n: 'Dashboard', d: 'Vista general del sistema.' }] },
    { id: 'usuarios', nombre: 'Usuarios', icono: 'ph-users-three', sub: [{ n: 'Gestión de Pasajeros', d: 'Administración de tiquetes.' }, { n: 'Roles', d: 'Permisos del sistema.' }] },
    { id: 'despachos', nombre: 'Despachos', icono: 'ph-paper-plane-tilt', sub: [{ n: 'Gestión de Despachos', d: 'Salidas de vehículos.' }, { n: 'Vehículos', d: 'Placas SICOV.' }, { n: 'Conductores', d: 'Licencias.' }] },
    { id: 'novedades', nombre: 'Novedades', icono: 'ph-warning-circle', sub: [{ n: 'Novedad Tipo 1', d: 'Reportes operativos.' }, { n: 'Novedad Tipo 2', d: 'Contingencias.' }] },
    { id: 'llegadas', nombre: 'Llegadas', icono: 'ph-map-pin', sub: [{ n: 'Llegada Tipo 1', d: 'Arribo a terminal.' }, { n: 'Cierre de Viaje', d: 'Finalización.' }] },
    { id: 'mantenimiento', nombre: 'Mantenimiento', icono: 'ph-wrench', sub: [{ n: 'Preventivo', d: 'Revisiones.' }, { n: 'Correctivo', d: 'Reparaciones.' }, { n: 'Protocolo Alistamiento', d: 'Revisión diaria.' }] },
    { id: 'parametricas', nombre: 'Paramétricas', icono: 'ph-list-numbers', sub: [{ n: 'Terminales', d: 'Lista nacional.' }, { n: 'Rutas', d: 'Trayectos.' }] }
];

// 4. LÓGICA DE INTERFAZ Y NAVEGACIÓN
window.cargarMenu = function() {
    const nav = document.getElementById('sidebar-nav');
    if(!nav) return;
    nav.innerHTML = CONFIG_MENU.map(mod => `
        <div class="nav-group" id="group-${mod.id}">
            <div class="nav-item-main" onclick="toggleAcordeon('${mod.id}')">
                <i class="ph ${mod.icono}"></i>
                <span>${mod.nombre}</span>
                <i class="ph ph-caret-down arrow-icon"></i>
            </div>
            <ul class="sub-menu">
                ${mod.sub.map(s => `<li class="sub-item" onclick="verSubmodulo('${mod.id}', '${s.n}')">${s.n}</li>`).join('')}
            </ul>
        </div>
    `).join('');
};

window.toggleAcordeon = function(id) {
    document.querySelectorAll('.nav-group').forEach(g => {
        if(g.id === `group-${id}`) g.classList.toggle('open');
        else g.classList.remove('open');
    });
};

window.verSubmodulo = function(modId, subNombre, vieneDelDashboard = false) {
    const mod = CONFIG_MENU.find(m => m.id === modId);
    if (!mod) return;
    const infoDetallada = DETALLES_SUBMODULOS[subNombre]; 
    
    const titleElem = document.getElementById('view-title');
    if(titleElem) {
        if(vieneDelDashboard) {
            titleElem.innerHTML = `
                <div style="display: flex; align-items: center; gap: 15px;">
                    <i class="ph ph-arrow-left" onclick="verSubmodulo('inicio', 'Dashboard')" style="cursor: pointer; background: #f0f0f0; padding: 8px; border-radius: 50%; color: #EF7B18; font-size: 1.2rem;"></i>
                    <span>${subNombre}</span>
                </div>`;
        } else {
            titleElem.innerText = subNombre;
        }
    }

    let htmlContent = "";

    if (subNombre === 'Dashboard') {
        htmlContent = `
            <div style="margin-bottom: 25px; padding: 15px; background: #e2e8f0; border-radius: 10px; display: flex; align-items: center; gap: 10px;">
                <label style="font-weight: bold; color: #334155;">Periodo Operativo:</label>
                <select id="selector-mes" onchange="cambiarVistaMes(this.value)" style="padding: 8px; border-radius: 5px; border: 1px solid #cbd5e1; outline: none; cursor: pointer;">
                    <option value="${mesActualKey}">Mes Actual (${mesActualKey})</option>
                    ${Object.keys(HISTORIAL_MENSUAL).reverse().map(m => `<option value="${m}">${m}</option>`).join('')}
                </select>
            </div>
            <div id="stats-container" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
                ${renderCards(VIAJEROS_DATOS.length, VEHICULOS_DATOS.length, CONDUCTORES_DATOS.length)}
            </div>`;
    } 
    else if (subNombre === 'Gestión de Pasajeros') {
        htmlContent = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin:0;">Pasajeros con Tiquetes</h3>
                    <button onclick="abrirModalTiquete()" style="background: #EF7B18; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-weight: bold;">+ Nuevo Tiquete</button>
                </div>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 12px; text-align: left;">Nombre Completo</th>
                                <th style="padding: 12px; text-align: left;">Cédula</th>
                                <th style="padding: 12px; text-align: left;">Celular</th>
                                <th style="padding: 12px; text-align: left;">Destino</th>
                                <th style="padding: 12px; text-align: left;">Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${VIAJEROS_DATOS.map(v => `
                                <tr style="border-bottom: 1px solid #edf2f7;">
                                    <td style="padding: 12px; font-weight: 500;">${v.nombre}</td>
                                    <td style="padding: 12px; color: #666;">${v.cedula}</td>
                                    <td style="padding: 12px; color: #666;">${v.celular}</td>
                                    <td style="padding: 12px;"><span style="background:#e0f2fe; color:#0369a1; padding:4px 8px; border-radius:15px; font-size:0.8rem;">${v.destino}</span></td>
                                    <td style="padding: 12px; font-weight: 700; color: #16a34a;">$${v.valor.toLocaleString()}</td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    } 
    else if (subNombre === 'Vehículos') {
        htmlContent = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin:0;">Flota Vehicular</h3>
                    <button onclick="alert('Funcionalidad de ingreso en desarrollo')" style="background: #EF7B18; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-weight: bold;">+ Ingresar Placa</button>
                </div>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 12px; text-align: left;">Placa</th>
                                <th style="padding: 12px; text-align: left;">Modelo</th>
                                <th style="padding: 12px; text-align: left;">Estado</th>
                                <th style="padding: 12px; text-align: left;">Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${VEHICULOS_DATOS.map((veh, i) => `
                                <tr style="border-bottom: 1px solid #edf2f7;">
                                    <td style="padding: 12px; font-weight: bold;">${veh.placa}</td>
                                    <td style="padding: 12px; color: #666;">${veh.modelo}</td>
                                    <td style="padding: 12px;">
                                        <span style="background:${veh.estado === 'Autorizado' ? '#DCFCE7' : '#FEE2E2'}; color:${veh.estado === 'Autorizado' ? '#15803D' : '#B91C1C'}; padding:4px 12px; border-radius:15px; font-size:0.8rem; font-weight:700;">${veh.estado}</span>
                                    </td>
                                    <td style="padding: 12px;">
                                        <button style="padding: 5px 10px; border-radius: 5px; border: 1px solid #ddd; cursor: pointer;">
                                            ${veh.estado === 'Autorizado' ? 'Desactivar' : 'Activar'}
                                        </button>
                                    </td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    }
    else if (subNombre === 'Conductores') {
        htmlContent = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin:0;">Personal de Conducción</h3>
                    <button onclick="alert('Funcionalidad de ingreso en desarrollo')" style="background: #EF7B18; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-weight: bold;">+ Nuevo Conductor</button>
                </div>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 12px; text-align: left;">Nombre Completo</th>
                                <th style="padding: 12px; text-align: left;">Cédula</th>
                                <th style="padding: 12px; text-align: left;">Estado</th>
                                <th style="padding: 12px; text-align: left;">Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${CONDUCTORES_DATOS.map((cond, i) => `
                                <tr style="border-bottom: 1px solid #edf2f7;">
                                    <td style="padding: 12px; font-weight: 500;">${cond.nombre}</td>
                                    <td style="padding: 12px; color: #666;">${cond.cedula}</td>
                                    <td style="padding: 12px;">
                                        <span style="background:${cond.estado === 'Vigente' ? '#DCFCE7' : '#FEE2E2'}; color:${cond.estado === 'Vigente' ? '#15803D' : '#B91C1C'}; padding:4px 12px; border-radius:15px; font-size:0.8rem; font-weight:700;">${cond.estado}</span>
                                    </td>
                                    <td style="padding: 12px;">
                                        <button style="padding: 5px 10px; border-radius: 5px; border: 1px solid #ddd; cursor: pointer;">
                                            ${cond.estado === 'Vigente' ? 'Suspender' : 'Activar'}
                                        </button>
                                    </td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    }
    else if (subNombre === 'Roles') {
        htmlContent = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin:0;">Configuración de Permisos</h3>
                    <span style="background: #e2e8f0; padding: 5px 12px; border-radius: 5px; font-size: 0.8rem; font-weight: bold; color: #475569;">Nivel: Administrador Maestro</span>
                </div>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse; background: white;">
                        <thead>
                            <tr style="background: #f1f5f9; border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 15px; text-align: left;">Perfil de Usuario</th>
                                <th style="padding: 15px; text-align: left;">Módulos Disponibles</th>
                                <th style="padding: 15px; text-align: left;">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                <td style="padding: 15px;"><strong>Administrador</strong></td>
                                <td style="padding: 15px;">Todos</td>
                                <td style="padding: 15px;"><span style="color:green;">Control Total</span></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div style="margin-top: 25px; padding: 15px; background: #fff7ed; border-radius: 8px;">
                    <p style="margin: 0; font-size: 0.85rem; color: #9a3412;"><strong>Nota:</strong> Los cambios deben ser autorizados por Réditos.</p>
                </div>
            </div>`;
    }
    else {
        htmlContent = `<div class="card"><h3>${subNombre}</h3><p>${infoDetallada ? infoDetallada.descripcion : "Módulo en construcción."}</p></div>`;
        if (infoDetallada && infoDetallada.campos) {
            htmlContent += `
                <div class="card" style="margin-top: 20px; border-left: 4px solid #EF7B18;">
                    <h4>Detalles Técnicos</h4>
                    <p style="font-size: 0.8rem; color: #666;">API: <code>${infoDetallada.endpoint}</code></p>
                    <ul style="list-style: none; padding: 0;">
                        ${infoDetallada.campos.map(c => `<li style="padding: 5px 0;"><i class="ph ph-database"></i> ${c}</li>`).join('')}
                    </ul>
                </div>`;
        }
    }

    const container = document.getElementById('view-container');
    if(container) container.innerHTML = htmlContent;
};

// =============================================
// 5. LÓGICA DE FOTO DE PERFIL (CORREGIDA)
// =============================================
window.cambiarFotoPerfil = function() {
    const input = document.getElementById('upload-photo');
    if (input) input.click();
};

window.actualizarFotoPerfil = function(event) {
    const archivo = event.target.files[0];
    const visor = document.getElementById('user-photo');
    if (archivo && visor) {
        const reader = new FileReader();
        reader.onload = function(e) {
            visor.src = e.target.result;
            localStorage.setItem('kiai_foto_perfil', e.target.result);
        };
        reader.readAsDataURL(archivo);
    }
};

window.borrarFoto = function() {
    const visor = document.getElementById('user-photo');
    const avatarDefault = "https://ui-avatars.com/api/?name=Admin+Kiai&background=EF7B18&color=fff";
    
    if (confirm("¿Estás seguro de que deseas eliminar tu foto de perfil?")) {
        if (visor) {
            visor.src = avatarDefault;
            localStorage.removeItem('kiai_foto_perfil');
            const input = document.getElementById('upload-photo');
            if (input) input.value = "";
        }
    }
};

// =============================================
// 6. LÓGICA DE AUTENTICACIÓN
// =============================================
window.intentarLogin = function() {
    const nitIn = document.getElementById('login-nit').value.trim();
    const passIn = document.getElementById('login-pass').value.trim();
    const user = db_usuarios.find(u => u.nit === nitIn && u.pass === passIn);
    
    if(!user) return alert("Credenciales incorrectas");
    
    document.getElementById('display-nit').innerText = "NIT: " + nitIn;
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-app').classList.remove('hidden');
    cargarMenu();
    verSubmodulo('inicio', 'Dashboard');
};

// 7. FUNCIONES OPERATIVAS
function renderCards(t, v, c) {
    return `
        <div class="card" onclick="verSubmodulo('despachos', 'Vehículos', true)" style="text-align: center; cursor: pointer;">
            <h3>Vehículos</h3>
            <p style="font-size: 2.5rem; font-weight: 900; color: #EF7B18;">${v}</p>
        </div>
        <div class="card" onclick="verSubmodulo('despachos', 'Conductores', true)" style="text-align: center; cursor: pointer;">
            <h3>Conductores</h3>
            <p style="font-size: 2.5rem; font-weight: 900; color: #EF7B18;">${c}</p>
        </div>
        <div class="card" onclick="verSubmodulo('usuarios', 'Gestión de Pasajeros', true)" style="text-align: center; cursor: pointer;">
            <h3>Tiquetes</h3>
            <p style="font-size: 2.5rem; font-weight: 900; color: #EF7B18;">${t}</p>
        </div>`;
}

window.cambiarVistaMes = function(mes) {
    const container = document.getElementById('stats-container');
    if (mes === mesActualKey) {
        container.innerHTML = renderCards(VIAJEROS_DATOS.length, VEHICULOS_DATOS.length, CONDUCTORES_DATOS.length);
    } else {
        const h = HISTORIAL_MENSUAL[mes];
        if(h) container.innerHTML = renderCards(h.tiquetes, h.vehiculos, h.conductores);
    }
};

window.abrirModalTiquete = function() {
    let modal = document.getElementById('modal-tiquete');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-tiquete';
        modal.style = "position: fixed; top:0; left:0; width:100%; height:100%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 9999;";
        modal.innerHTML = `
            <div class="card" style="width: 350px; background: white; padding: 25px; border-radius: 12px;">
                <h3 style="margin-top: 0; color:#EF7B18;">Nueva Venta</h3>
                <input type="text" id="new-nom" placeholder="Nombre completo" class="modal-input" style="width:100%; margin-bottom:10px; padding:8px;">
                <input type="text" id="new-ced" placeholder="Cédula" class="modal-input" style="width:100%; margin-bottom:10px; padding:8px;">
                <input type="number" id="new-val" placeholder="Valor $" class="modal-input" style="width:100%; margin-bottom:10px; padding:8px;">
                <div style="display: flex; gap: 10px; margin-top:15px;">
                    <button onclick="cerrarModalTiquete()" style="flex: 1; padding: 10px; cursor:pointer;">Cancelar</button>
                    <button onclick="guardarNuevoTiquete()" style="flex: 1; padding: 10px; background: #EF7B18; color:white; border:none; cursor:pointer;">Guardar</button>
                </div>
            </div>`;
        document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
};

window.cerrarModalTiquete = function() { document.getElementById('modal-tiquete').style.display = 'none'; };

window.guardarNuevoTiquete = function() {
    const n = document.getElementById('new-nom').value;
    const c = document.getElementById('new-ced').value;
    const v = document.getElementById('new-val').value;
    if(!n || !c || !v) return alert("Complete los campos");
    
    VIAJEROS_DATOS.unshift({ nombre: n, cedula: c, celular: "N/A", destino: "Por definir", valor: parseInt(v) });
    localStorage.setItem('kiai_viajeros', JSON.stringify(VIAJEROS_DATOS));
    cerrarModalTiquete();
    verSubmodulo('usuarios', 'Gestión de Pasajeros'); 
};

window.logout = function() { location.reload(); };

// Cargar foto y estado inicial al iniciar
window.addEventListener('DOMContentLoaded', () => {
    const fotoGuardada = localStorage.getItem('kiai_foto_perfil');
    const visor = document.getElementById('user-photo');
    const avatarDefault = "https://ui-avatars.com/api/?name=Admin+Kiai&background=EF7B18&color=fff";
    
    if (visor) {
        visor.src = fotoGuardada ? fotoGuardada : avatarDefault;
    }
});