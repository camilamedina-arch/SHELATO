from rest_framework import serializers
from .models import Lead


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