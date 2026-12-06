from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    health_check,
    LeadListCreateView,
    LeadDetailUpdateView,
    cambiar_estado_lead,
    LeadInteraccionListCreateView,
    obtener_metricas,
)

urlpatterns = [
    path("health/", health_check, name="health-check"),
    path("auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("leads/", LeadListCreateView.as_view(), name="lead-list-create"),
    path("leads/<int:pk>/", LeadDetailUpdateView.as_view(), name="lead-detail-update"),
    path("leads/<int:pk>/estado/", cambiar_estado_lead, name="lead-cambiar-estado"),
    path("leads/<int:pk>/interacciones/", LeadInteraccionListCreateView.as_view(), name="lead-interacciones"),
    path("metricas/", obtener_metricas, name="metricas"),
]