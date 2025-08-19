#!/bin/bash

# Script para inicializar el sistema de gestión de citas médicas

echo "🏥 Inicializando Sistema de Gestión de Citas Médicas"
echo "================================================"

# Verificar si Docker está instalado
if ! command -v docker &> /dev/null; then
    echo "❌ Docker no está instalado. Por favor instale Docker primero."
    exit 1
fi

# Verificar si Docker Compose está instalado
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose no está instalado. Por favor instale Docker Compose primero."
    exit 1
fi

echo "✅ Docker y Docker Compose detectados"

# Crear directorios para volúmenes si no existen
echo "📁 Creando directorios de datos..."
mkdir -p ./data/mysql-agendamiento
mkdir -p ./data/mysql-medicos
mkdir -p ./data/mysql-pacientes
mkdir -p ./data/mysql-notificaciones
mkdir -p ./data/rabbitmq

echo "🔧 Construyendo contenedores..."
docker-compose build

echo "🚀 Iniciando servicios..."
docker-compose up -d

echo "⏳ Esperando que los servicios se inicializen..."
sleep 30

echo "🔍 Verificando estado de los servicios..."
docker-compose ps

echo ""
echo "✅ Sistema iniciado correctamente!"
echo ""
echo "🌐 URLs de acceso:"
echo "  - Frontend:           http://localhost:3001"
echo "  - API Gateway:        http://localhost:3000"
echo "  - RabbitMQ Management: http://localhost:15672 (admin/admin123)"
echo ""
echo "🧪 Para verificar que todo funciona, pruebe:"
echo "  curl http://localhost:3000/health"
echo ""
echo "📖 Para ver los logs:"
echo "  docker-compose logs -f [servicio]"
echo ""
echo "🛑 Para detener el sistema:"
echo "  docker-compose down"
echo ""
