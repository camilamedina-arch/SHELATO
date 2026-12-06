from rest_framework import serializers
from .models import Lead, Interaccion


class LeadSerializer(serializers.ModelSerializer):
    asignado_a_username = serializers.CharField(source="asignado_a.username", read_only=True)

    class Meta:
        model = Lead
        fields = [
            "id", "nombre", "correo", "telefono", "interes",
            "mensaje", "fuente", "estado", "asignado_a",
            "asignado_a_username", "creado_en", "actualizado_en",
        ]
        read_only_fields = ["id", "estado", "creado_en", "actualizado_en"]

    def validate_nombre(self, value):
        if len(value.strip()) < 3:
            raise serializers.ValidationError("El nombre debe tener al menos 3 caracteres.")
        return value.strip()

    def validate_telefono(self, value):
        if len(value.strip()) < 8:
            raise serializers.ValidationError("El teléfono debe tener al menos 8 dígitos.")
        return value.strip()


class InteraccionSerializer(serializers.ModelSerializer):
    registrado_por_username = serializers.CharField(source="registrado_por.username", read_only=True)

    class Meta:
        model = Interaccion
        fields = ["id", "lead", "registrado_por", "registrado_por_username", "tipo", "nota", "fecha"]
        read_only_fields = ["id", "lead", "registrado_por", "registrado_por_username"]

    def validate_nota(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("La nota de la interacción no puede estar vacía.")
        return value.strip()

    def validate_tipo(self, value):
        permitidos = ["llamada", "whatsapp", "correo", "reunion"]
        if value not in permitidos:
            raise serializers.ValidationError(f"Tipo inválido. Opciones permitidas: {', '.join(permitidos)}.")
        return value