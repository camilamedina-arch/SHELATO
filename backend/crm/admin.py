from django.contrib import admin
from .models import Lead, Interaccion


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "correo", "telefono", "fuente", "estado", "asignado_a", "creado_en")
    list_filter = ("estado", "fuente")
    search_fields = ("nombre", "correo")


@admin.register(Interaccion)
class InteraccionAdmin(admin.ModelAdmin):
    list_display = ("id", "lead", "tipo", "registrado_por", "fecha")
    list_filter = ("tipo",)
    search_fields = ("lead__nombre", "nota")