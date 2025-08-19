# Sistema de Gestión de Citas Médicas

Sistema de gestión de citas médicas desarrollado con arquitectura de microservicios siguiendo los principios DDD (Domain-Driven Design) y CQRS (Command Query Responsibility Segregation).

## 📋 Descripción

Este sistema permite la gestión completa de citas médicas, incluyendo:

- **Agendamiento de citas**: Crear, modificar y cancelar citas médicas
- **Gestión de médicos**: Administrar información de médicos y sus horarios
- **Gestión de pacientes**: Mantener registro de pacientes y su historial médico
- **Notificaciones**: Sistema automático de notificaciones por eventos

## 🏗️ Arquitectura

### Microservicios

1. **API Gateway** (Puerto 3000)
   - Punto de entrada único al sistema
   - Enrutamiento a microservicios
   - Manejo de CORS y seguridad básica

2. **Servicio de Agendamiento** (Puerto 3001)
   - Gestión de citas médicas
   - Validación de disponibilidad
   - Publicación de eventos de dominio

3. **Servicio de Médicos** (Puerto 3002)
   - Gestión de información de médicos
   - Horarios de atención
   - Verificación de disponibilidad

4. **Servicio de Pacientes** (Puerto 3003)
   - Gestión de información de pacientes
   - Historial médico
   - Datos de contacto

5. **Servicio de Notificaciones** (Puerto 3004)
   - Procesamiento de eventos de dominio
   - Envío de notificaciones (email, SMS, sistema)
   - Seguimiento de notificaciones

### Tecnologías Utilizadas

- **Backend**: Node.js + Express
- **Frontend**: Next.js + TypeScript + Tailwind CSS
- **Base de Datos**: MySQL (una instancia por microservicio)
- **Message Broker**: RabbitMQ
- **Contenedores**: Docker + Docker Compose

## 🚀 Instalación y Ejecución

### Prerrequisitos

- Docker y Docker Compose
- Node.js 18+ (para desarrollo)
- MySQL (si ejecuta sin Docker)
- RabbitMQ (si ejecuta sin Docker)

### Ejecución con Docker Compose (Recomendado)

1. **Clonar el repositorio**:
   ```bash
   git clone <repositorio>
   cd GestiónCitasMedicas
   ```

2. **Ejecutar todos los servicios**:
   ```bash
   docker-compose up -d
   ```

3. **Verificar que los servicios estén ejecutándose**:
   ```bash
   docker-compose ps
   ```

4. **Acceder a la aplicación**:
   - Frontend: http://localhost:3001
   - API Gateway: http://localhost:3000
   - RabbitMQ Management: http://localhost:15672 (admin/admin123)

### Ejecución en Desarrollo

1. **Instalar dependencias para cada microservicio**:
   ```bash
   # API Gateway
   cd microservicios/api-gateway
   npm install
   
   # Agendamiento
   cd ../agendamiento
   npm install
   
   # Médicos
   cd ../medicos
   npm install
   
   # Pacientes
   cd ../pacientes
   npm install
   
   # Notificaciones
   cd ../notificaciones
   npm install
   
   # Frontend
   cd ../../frontend
   npm install
   ```

2. **Configurar bases de datos MySQL**:
   ```sql
   CREATE DATABASE citas_medicas;
   CREATE DATABASE medicos;
   CREATE DATABASE pacientes;
   CREATE DATABASE notificaciones;
   ```

3. **Iniciar RabbitMQ**:
   ```bash
   docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management
   ```

4. **Ejecutar cada servicio**:
   ```bash
   # En terminales separadas
   cd microservicios/api-gateway && npm run dev
   cd microservicios/agendamiento && npm run dev
   cd microservicios/medicos && npm run dev
   cd microservicios/pacientes && npm run dev
   cd microservicios/notificaciones && npm run dev
   cd frontend && npm run dev
   ```

## 📚 API Documentation

### Endpoints Principales

#### Citas
- `GET /api/citas` - Obtener todas las citas
- `POST /api/citas` - Crear nueva cita
- `PUT /api/citas/:id` - Modificar cita
- `DELETE /api/citas/:id` - Cancelar cita
- `GET /api/citas/paciente/:id` - Citas por paciente
- `GET /api/citas/medico/:id` - Citas por médico

#### Médicos
- `GET /api/medicos` - Obtener médicos
- `POST /api/medicos` - Crear médico
- `PUT /api/medicos/:id` - Actualizar médico
- `GET /api/medicos/:id/disponibilidad` - Verificar disponibilidad
- `GET /api/medicos/:id/horarios` - Obtener horarios

#### Pacientes
- `GET /api/pacientes` - Obtener pacientes
- `POST /api/pacientes` - Crear paciente
- `PUT /api/pacientes/:id` - Actualizar paciente
- `GET /api/pacientes/:id/historial` - Obtener historial médico

#### Notificaciones
- `GET /api/notificaciones` - Obtener notificaciones
- `POST /api/notificaciones` - Crear notificación manual
- `PUT /api/notificaciones/:id/marcar-leida` - Marcar como leída

### Ejemplo de Uso

**Crear una cita**:
```json
POST /api/citas
{
  "paciente_id": "uuid-paciente",
  "medico_id": "uuid-medico",
  "fecha_hora": "2024-12-20T10:00:00",
  "motivo": "Consulta general"
}
```

**Crear un médico**:
```json
POST /api/medicos
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "especialidad": "Cardiología",
  "telefono": "+1234567890",
  "email": "juan.perez@hospital.com",
  "numero_licencia": "MED-12345"
}
```

## 🔧 Configuración

### Variables de Entorno

Cada microservicio tiene su archivo `.env` con la configuración necesaria:

**API Gateway**:
```env
PORT=3000
AGENDAMIENTO_SERVICE=http://localhost:3001
MEDICOS_SERVICE=http://localhost:3002
PACIENTES_SERVICE=http://localhost:3003
NOTIFICACIONES_SERVICE=http://localhost:3004
```

**Microservicios**:
```env
PORT=300X
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password
DB_NAME=nombre_db
RABBITMQ_URL=amqp://localhost
```

## 🧪 Testing

Para probar los servicios:

1. **Health Checks**:
   ```bash
   curl http://localhost:3000/health
   curl http://localhost:3001/health
   curl http://localhost:3002/health
   curl http://localhost:3003/health
   curl http://localhost:3004/health
   ```

2. **Crear datos de prueba**:
   ```bash
   # Crear un médico
   curl -X POST http://localhost:3000/api/medicos \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Dr. Juan",
       "apellido": "Pérez",
       "especialidad": "Cardiología",
       "email": "juan@test.com",
       "numero_licencia": "MED001"
     }'
   
   # Crear un paciente
   curl -X POST http://localhost:3000/api/pacientes \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "María",
       "apellido": "García",
       "fecha_nacimiento": "1985-05-15",
       "genero": "F",
       "email": "maria@test.com",
       "numero_identidad": "12345678"
     }'
   ```

## 📁 Estructura del Proyecto

```
GestiónCitasMedicas/
├── microservicios/
│   ├── api-gateway/
│   ├── agendamiento/
│   ├── medicos/
│   ├── pacientes/
│   └── notificaciones/
├── frontend/
├── docker/
├── docker-compose.yml
└── README.md
```

## 🔍 Monitoreo

- **RabbitMQ Management**: http://localhost:15672
- **Logs de aplicación**: `docker-compose logs [servicio]`
- **Health checks**: Cada servicio expone `/health`

## 🛠️ Desarrollo

### Principios Aplicados

1. **Domain-Driven Design (DDD)**:
   - Separación clara de dominios
   - Agregados y entidades bien definidos
   - Eventos de dominio para comunicación

2. **CQRS (Command Query Responsibility Segregation)**:
   - Separación de comandos y consultas
   - Repositorios especializados

3. **Event-Driven Architecture**:
   - Comunicación asíncrona entre servicios
   - Bus de eventos con RabbitMQ

4. **Microservicios**:
   - Servicios independientes y especializados
   - Base de datos por servicio
   - API Gateway como punto de entrada

## 📝 Notas de Implementación

- Las notificaciones por email y SMS están simuladas en desarrollo
- Los IDs utilizan UUID v4 para garantizar unicidad
- Cada servicio maneja su propia base de datos
- Los eventos se procesan de forma asíncrona
- El frontend incluye manejo de errores y estados de carga

## 🤝 Contribución

1. Fork el proyecto
2. Crear una rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit los cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.
