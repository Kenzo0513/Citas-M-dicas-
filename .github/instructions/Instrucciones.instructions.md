---
applyTo: '**'
---
Desarrollo de un Prototipo para la Automatización de la Gestión de Citas Médicas 
Diseñar,  desarrollar  e  implementar  un  prototipo  funcional  para  la  automatización  de  los 
procesos  de  negocio  de  agendamiento,  modificación  y  anulación  de  turnos  médicos  en  un 
centro  de  salud.  El  sistema  deberá  seguir  una  arquitectura  de  microservicios  robusta, 
escalable y mantenible. 
Alcance Funcional: 
El prototipo debe cubrir por completo los siguientes tres flujos de negocio: 
1. Agendamiento de un nuevo turno médico. 
2. Modificación de un turno médico existente. 
3. Anulación de un turno médico existente. 
4. Consulta de turnos y su estado 
Requisitos Técnicos y Arquitectónicos: 
La solución deberá adherirse estrictamente a los siguientes lineamientos técnicos: 
1. Arquitectura: La implementación se basará en la arquitectura de microservicios y los 
diagramas de procesos de negocio previamente definidos. Se evaluará la fidelidad a los 
componentes y flujos propuestos. 
2. Estructura de Microservicios: Cada microservicio desarrollado deberá presentar una clara 
separación de responsabilidades en, como mínimo, tres capas lógicas: una capa de 
Controlador para la exposición de la API, una capa de Lógica de Negocio para las 
operaciones del dominio y una capa de Repositorio para la persistencia de datos. 
3. Empaquetado: Aunque no se requiere un despliegue en una infraestructura de nube 
pública, cada microservicio deberá ser empaquetado como una unidad independiente y 
ejecutable, por ejemplo, mediante contenedores (ej. Docker), para simular su preparación 
para un entorno distribuido. 
4. Interfaces: Las interfaces de comunicación entre microservicios deberán ser sin estado 
(stateless). 
5. Configuración: Toda la configuración de la aplicación, como cadenas de conexión a bases 
de datos, puertos o URLs de otros servicios, deberá ser externa al paquete de la aplicación, 
permitiendo su modificación sin necesidad de recompilar el código fuente. 
Criterios de Evaluación: 
La valoración del proyecto se centrará en los siguientes puntos: - Ajuste al Proceso y Componentes: La correcta interpretación y aplicación de los diagramas 
de procesos y componentes definidos. 
- Funcionalidad y Usabilidad: El prototipo debe ser completamente funcional para los tres 
procesos mencionados, estable y con una interfaz de usuario clara e intuitiva. - Calidad Técnica: La implementación de las capas, la statelessness de las interfaces y la 
externalización de la configuración. - Presentación y Conceptos: La claridad en la presentación final del proyecto, demostrando 
un sólido entendimiento de los conceptos de arquitectura de software aplicados. 

---
Microservicios:
- Agendamiento
- Notificaciones
- Médicos
- Pacientes
- Api Gateway
- Frontend

----
Tecnologías:
Backend:
- Docker
- MySQL
- RabbitMQ
Frontend:
- NextJs

---
Diagrama componentes:
Componente Cliente: 1.- HTTp Request (Solicita Cita al APi gateway al microservicio de Agendamiento)
- Frontend
Componenten infraestructra: 
- Api Gateway
- Bus Eventos

Componente Microservicio:
- Microservicio Agendamiento (2.- Publica Evento (CitaConfirmada en el Bus de Eventos), Consulta disponibilidad del médico al microservicio de Medicos)
- Microservicio Notificaciones (Escucha Evento (CitaConfirmada) y Envía Notificación,Consulta email/telefono(datos del paciente) al microservicio de pacientes)
- Microservicio Médicos
- Microservicio Pacientes

---
Diagrama Proceso de Agendamiento
Paciente:
1.- Solicita Turno (Se realiza la solicitud)

Estadística:
2.- Buscar paciente
3.- Buscar disponibilidad de turno
4.- Turno disponible?
5.- No: Crear turno extra (Volver paso 3), Si: Registrar Turno
6.- Notificar

Paciente: Cita Agendada/Proceso Terminado