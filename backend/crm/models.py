from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class Lead(models.Model):
    class Fuente(models.TextChoices):
        LANDING_WEB = "landing_web", "Landing Web"
        INSTAGRAM = "instagram", "Instagram"
        FACEBOOK = "facebook", "Facebook"
        WHATSAPP = "whatsapp", "WhatsApp"
        REFERIDO = "referido", "Referido"

    class Estado(models.TextChoices):
        NUEVO = "nuevo", "Nuevo"
        CONTACTADO = "contactado", "Contactado"
        COTIZADO = "cotizado", "Cotizado"
        GANADO = "ganado", "Ganado"
        PERDIDO = "perdido", "Perdido"

    nombre = models.CharField(max_length=120)
    correo = models.EmailField(max_length=150)
    telefono = models.CharField(max_length=20)
    interes = models.CharField(max_length=200)
    mensaje = models.TextField(blank=True, default="")
    fuente = models.CharField(max_length=20, choices=Fuente.choices, default=Fuente.LANDING_WEB)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.NUEVO)
    asignado_a = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="leads_asignados"
    )
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-creado_en"]

    def __str__(self):
        return f"{self.nombre} ({self.get_estado_display()})"


class Interaccion(models.Model):
    class Tipo(models.TextChoices):
        LLAMADA = "llamada", "Llamada"
        WHATSAPP = "whatsapp", "WhatsApp"
        CORREO = "correo", "Correo"
        REUNION = "reunion", "Reunión"
        CAMBIO_ESTADO = "cambio_estado", "Cambio de estado"

    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name="interacciones")
    registrado_por = models.ForeignKey(User, on_delete=models.PROTECT, related_name="interacciones_registradas")
    tipo = models.CharField(max_length=20, choices=Tipo.choices)
    nota = models.TextField()
    fecha = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["fecha"] # Orden cronológico como pide la HU-06

    def __str__(self):
        return f"{self.get_tipo_display()} - {self.lead.nombre}"