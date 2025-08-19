@echo off
REM Script para inicializar el sistema de gestión de citas médicas en Windows

echo 🏥 Inicializando Sistema de Gestión de Citas Médicas
echo ================================================

REM Verificar si Docker está instalado
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker no está instalado. Por favor instale Docker primero.
    pause
    exit /b 1
)

REM Verificar si Docker Compose está instalado
docker-compose --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker Compose no está instalado. Por favor instale Docker Compose primero.
    pause
    exit /b 1
)

echo ✅ Docker y Docker Compose detectados

REM Crear directorios para volúmenes si no existen
echo 📁 Creando directorios de datos...
if not exist ".\data\mysql-agendamiento" mkdir ".\data\mysql-agendamiento"
if not exist ".\data\mysql-medicos" mkdir ".\data\mysql-medicos"
if not exist ".\data\mysql-pacientes" mkdir ".\data\mysql-pacientes"
if not exist ".\data\mysql-notificaciones" mkdir ".\data\mysql-notificaciones"
if not exist ".\data\rabbitmq" mkdir ".\data\rabbitmq"

echo 🔧 Construyendo contenedores...
docker-compose build

echo 🚀 Iniciando servicios...
docker-compose up -d

echo ⏳ Esperando que los servicios se inicializen...
timeout /t 30 /nobreak >nul

echo 🔍 Verificando estado de los servicios...
docker-compose ps

echo.
echo ✅ Sistema iniciado correctamente!
echo.
echo 🌐 URLs de acceso:
echo   - Frontend:           http://localhost:3001
echo   - API Gateway:        http://localhost:3000
echo   - RabbitMQ Management: http://localhost:15672 (admin/admin123)
echo.
echo 🧪 Para verificar que todo funciona, pruebe:
echo   curl http://localhost:3000/health
echo.
echo 📖 Para ver los logs:
echo   docker-compose logs -f [servicio]
echo.
echo 🛑 Para detener el sistema:
echo   docker-compose down
echo.

pause
