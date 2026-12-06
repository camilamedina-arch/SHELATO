from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from .models import Lead, Interaccion
from .serializers import LeadSerializer, InteraccionSerializer

TRANSICIONES_PERMITIDAS = {
    "nuevo": ["contactado", "perdido"],
    "contactado": ["cotizado", "perdido"],
    "cotizado": ["ganado", "perdido"],
    "ganado": [],
    "perdido": [],
}


def es_admin(user):
    return user.is_superuser or user.groups.filter(name__iexact="administrador").exists()


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def health_check(request):
    return Response({"status": "ok", "servicio": "CRM SHELATO API"})


class LeadListCreateView(generics.ListCreateAPIView):
    serializer_class = LeadSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = Lead.objects.all() if es_admin(user) else Lead.objects.filter(Q(asignado_a=user) | Q(asignado_a__isnull=True))

        estado = self.request.query_params.get("estado")
        fuente = self.request.query_params.get("fuente")
        q = self.request.query_params.get("q")
        if estado:
            queryset = queryset.filter(estado=estado)
        if fuente:
            queryset = queryset.filter(fuente=fuente)
        if q:
            queryset = queryset.filter(
                Q(nombre__icontains=q) | Q(correo__icontains=q) | Q(interes__icontains=q)
            )
        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        # Si un vendedor intenta asignar a otra persona al crear, devolver 403
        if not es_admin(user) and "asignado_a" in self.request.data and self.request.data["asignado_a"] not in [None, "", user.id]:
            raise PermissionDenied("Solo un administrador puede asignar leads a otros vendedores.")
        # Si es vendedor y no envió asignado_a, se le asigna automáticamente a él mismo
        if not es_admin(user):
            serializer.save(asignado_a=user)
        else:
            serializer.save()


class LeadDetailUpdateView(generics.RetrieveUpdateAPIView):
    serializer_class = LeadSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "put", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        # Devuelve 404 automático si el vendedor intenta ver un lead de otro vendedor
        if es_admin(user):
            return Lead.objects.all()
        return Lead.objects.filter(Q(asignado_a=user) | Q(asignado_a__isnull=True))

    def perform_update(self, serializer):
        user = self.request.user
        if not es_admin(user) and "asignado_a" in self.request.data:
            nuevo_asignado = self.request.data.get("asignado_a")
            actual_asignado = serializer.instance.asignado_a.id if serializer.instance.asignado_a else None
            if str(nuevo_asignado) != str(actual_asignado):
                raise PermissionDenied("Un vendedor no tiene permiso para asignar leads.")
        serializer.save()


@api_view(["PATCH"])
@permission_classes([permissions.IsAuthenticated])
def cambiar_estado_lead(request, pk):
    user = request.user
    queryset = Lead.objects.all() if es_admin(user) else Lead.objects.filter(Q(asignado_a=user) | Q(asignado_a__isnull=True))
    lead = get_object_or_404(queryset, pk=pk)

    # Un vendedor solo cambia estado en sus leads asignados (si no está asignado, 403)
    if not es_admin(user) and lead.asignado_a != user:
        raise PermissionDenied("Solo puedes cambiar el estado de los leads asignados a ti.")

    nuevo_estado = request.data.get("estado")
    if not nuevo_estado:
        return Response({"estado": ["Este campo es obligatorio."]}, status=status.HTTP_400_BAD_REQUEST)

    estado_actual = lead.estado
    permitidos = TRANSICIONES_PERMITIDAS.get(estado_actual, [])

    if nuevo_estado not in permitidos:
        return Response(
            {"error": f"Transición no permitida: no se puede pasar de '{estado_actual}' a '{nuevo_estado}'."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    lead.estado = nuevo_estado
    lead.save()

    # Registro automático en el historial
    Interaccion.objects.create(
        lead=lead,
        registrado_por=user,
        tipo=Interaccion.Tipo.CAMBIO_ESTADO,
        nota=f"Cambio de estado: de '{estado_actual}' a '{nuevo_estado}'.",
    )

    return Response(LeadSerializer(lead).data, status=status.HTTP_200_OK)


class LeadInteraccionListCreateView(generics.ListCreateAPIView):
    serializer_class = InteraccionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_lead(self):
        user = self.request.user
        queryset = Lead.objects.all() if es_admin(user) else Lead.objects.filter(Q(asignado_a=user) | Q(asignado_a__isnull=True))
        return get_object_or_404(queryset, pk=self.kwargs["pk"])

    def get_queryset(self):
        lead = self.get_lead()
        return Interaccion.objects.filter(lead=lead).order_by("fecha")

    def perform_create(self, serializer):
        lead = self.get_lead()
        user = self.request.user
        if not es_admin(user) and lead.asignado_a != user:
            raise PermissionDenied("Solo puedes registrar interacciones en tus leads asignados.")
        serializer.save(lead=lead, registrado_por=user)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def obtener_metricas(request):
    user = request.user
    queryset = Lead.objects.all() if es_admin(user) else Lead.objects.filter(asignado_a=user)

    total_leads = queryset.count()

    # Conteo por estado asegurando todas las llaves
    estados_base = {"nuevo": 0, "contactado": 0, "cotizado": 0, "ganado": 0, "perdido": 0}
    for item in queryset.values("estado").annotate(total=Count("id")):
        estados_base[item["estado"]] = item["total"]

    # Conteo por fuente
    fuentes_base = {"landing_web": 0, "instagram": 0, "facebook": 0, "whatsapp": 0, "referido": 0}
    for item in queryset.values("fuente").annotate(total=Count("id")):
        fuentes_base[item["fuente"]] = item["total"]

    ganados = estados_base["ganado"]
    tasa_conversion = round((ganados / total_leads) * 100, 2) if total_leads > 0 else 0.0

    return Response({
        "total_leads": total_leads,
        "por_estado": estados_base,
        "por_fuente": fuentes_base,
        "tasa_conversion": tasa_conversion,
    })