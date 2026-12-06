import random
from datetime import timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User, Group
from django.utils import timezone
from crm.models import Lead, Interaccion


class Command(BaseCommand):
    help = "Carga grupos, usuarios de demostración y 24 leads ficticios para SHELATO CRM"

    def handle(self, *args, **kwargs):
        # 1. Crear grupos
        grupo_admin, _ = Group.objects.get_or_create(name="administrador")
        grupo_vendedor, _ = Group.objects.get_or_create(name="vendedor")

        # 2. Crear usuarios de prueba
        admin_user, created = User.objects.get_or_create(
            username="admin_shelato",
            defaults={"email": "admin@shelato.ni", "is_staff": True, "is_superuser": True},
        )
        if created:
            admin_user.set_password("Shelato2026*")
            admin_user.save()
        admin_user.groups.add(grupo_admin)

        vendedor1, created = User.objects.get_or_create(
            username="vendedor1",
            defaults={"email": "vendedor1@shelato.ni"},
        )
        if created:
            vendedor1.set_password("Shelato2026*")
            vendedor1.save()
        vendedor1.groups.add(grupo_vendedor)

        vendedor2, created = User.objects.get_or_create(
            username="vendedor2",
            defaults={"email": "vendedor2@shelato.ni"},
        )
        if created:
            vendedor2.set_password("Shelato2026*")
            vendedor2.save()
        vendedor2.groups.add(grupo_vendedor)

        # 3. Limpiar leads anteriores de demo si se vuelve a correr
        Interaccion.objects.all().delete()
        Lead.objects.all().delete()

        leads_data = [
            ("María Fernanda López", "maria.lopez@ejemplo.com", "8844-1122", "2 kilos personalizados (Fresa, Vainilla)", "instagram", "nuevo", vendedor1),
            ("Carlos Alberto Ruiz", "carlos.ruiz@ejemplo.com", "8765-4321", "Kilo familiar 4 sabores con toppings", "landing_web", "contactado", vendedor1),
            ("Andrea Sofía Martínez", "andrea.m@ejemplo.com", "8811-2233", "3 kilos para cumpleaños infantil", "whatsapp", "cotizado", vendedor1),
            ("Diego Armando Solís", "diego.solis@ejemplo.com", "8234-5678", "2 kilos variados para reunión", "facebook", "ganado", vendedor1),
            ("Paola Cristina Ortiz", "paola.ortiz@ejemplo.com", "8711-2233", "Kilo 4 sabores con galleta triturada", "instagram", "nuevo", vendedor2),
            ("Héctor Luis Navarro", "hector.n@ejemplo.com", "8655-4433", "1 kilo Chocolate y Café", "landing_web", "contactado", vendedor2),
            ("Sofía Alejandra Reyes", "sofia.reyes@ejemplo.com", "8499-8877", "2 kilos para graduación", "whatsapp", "cotizado", vendedor2),
            ("Manuel Esteban Silva", "manuel.silva@ejemplo.com", "8377-6655", "1 kilo personalizado", "referido", "nuevo", None),
            ("Camila Beatriz Zeledón", "camila.z@ejemplo.com", "8900-1122", "1 kilo Fresa, Vainilla, Cookies", "instagram", "ganado", vendedor1),
            ("José Miguel Castro", "jose.castro@ejemplo.com", "8512-3456", "Pedido evento corporativo 5 kilos", "landing_web", "cotizado", vendedor1),
            ("Lucía del Carmen Díaz", "lucia.diaz@ejemplo.com", "8899-7766", "1 kilo sin azúcar añadido", "whatsapp", "perdido", vendedor1),
            ("Fernando José Morales", "fernando.m@ejemplo.com", "8744-5566", "2 kilos sabores tropicales", "facebook", "contactado", vendedor2),
            ("Valeria Patricia Gómez", "valeria.g@ejemplo.com", "8622-3344", "1 kilo Chocomenta y Brownie", "instagram", "ganado", vendedor2),
            ("Roberto Carlos Herrera", "roberto.h@ejemplo.com", "8411-9988", "Combo fiesta 4 kilos + conos", "referido", "cotizado", vendedor1),
            ("Gabriela Isabel Torres", "gabriela.t@ejemplo.com", "8355-2211", "1 kilo Maracuyá y Mango", "instagram", "nuevo", None),
            ("Andrés Felipe Mendoza", "andres.m@ejemplo.com", "8944-6677", "2 kilos aniversario", "whatsapp", "ganado", vendedor1),
            ("Daniela Carolina Vargas", "daniela.v@ejemplo.com", "8822-4455", "1 kilo Pistacho y Avellana", "landing_web", "perdido", vendedor2),
            ("Oscar Eduardo Jiménez", "oscar.j@ejemplo.com", "8788-9900", "3 kilos boda civil", "referido", "cotizado", vendedor2),
            ("Natalia María Romero", "natalia.r@ejemplo.com", "8699-1122", "1 kilo Dulce de Leche", "facebook", "nuevo", vendedor1),
            ("Javier Alejandro Pineda", "javier.p@ejemplo.com", "8533-7788", "2 kilos mixto familiar", "whatsapp", "contactado", vendedor1),
            ("Elena Patricia Chávez", "elena.c@ejemplo.com", "8466-5544", "1 kilo Frutos Rojos", "instagram", "ganado", vendedor2),
            ("Ricardo Antonio Aguilar", "ricardo.a@ejemplo.com", "8322-8899", "4 kilos evento escolar", "landing_web", "contactado", None),
            ("Mónica Beatriz Salinas", "monica.s@ejemplo.com", "8977-3322", "1 kilo Tiramisú", "referido", "perdido", vendedor1),
            ("Sebastián José Duarte", "sebastian.d@ejemplo.com", "8866-1199", "2 kilos cumpleaños", "instagram", "ganado", vendedor1),
        ]

        tipos_interaccion = ["llamada", "whatsapp", "correo", "reunion"]
        notas_ejemplo = [
            "Cliente consultó disponibilidad de sabores para el fin de semana.",
            "Se envió catálogo de combinaciones de 1kg y precios de envío en León.",
            "Confirmó interés en paquete con toppings incluidos.",
            "Se acordó fecha de entrega y método de pago.",
        ]

        ahora = timezone.now()
        for idx, (nombre, correo, tel, interes, fuente, estado, asignado) in enumerate(leads_data):
            lead = Lead.objects.create(
                nombre=nombre,
                correo=correo,
                telefono=tel,
                interes=interes,
                mensaje=f"Consulta generada desde {fuente}.",
                fuente=fuente,
                estado=estado,
                asignado_a=asignado,
            )
            # Agregar 1 o 2 interacciones si el lead ya avanzó de 'nuevo'
            if estado != "nuevo" and asignado is not None:
                Interaccion.objects.create(
                    lead=lead,
                    registrado_por=asignado,
                    tipo=random.choice(tipos_interaccion),
                    nota=random.choice(notas_ejemplo),
                    fecha=ahora - timedelta(hours=idx + 2),
                )
                Interaccion.objects.create(
                    lead=lead,
                    registrado_por=asignado,
                    tipo=Interaccion.Tipo.CAMBIO_ESTADO,
                    nota=f"Cambio de estado registrado: estado actual '{estado}'.",
                    fecha=ahora - timedelta(hours=idx + 1),
                )

        self.stdout.write(self.style.SUCCESS("¡Datos de demostración cargados con éxito (24 leads y 3 usuarios)!"))