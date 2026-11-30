from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import health_check, LeadListCreateView, LeadDetailUpdateView

urlpatterns = [
    path("health/", health_check, name="health-check"),
    path("auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("leads/", LeadListCreateView.as_view(), name="lead-list-create"),
    path("leads/<int:pk>/", LeadDetailUpdateView.as_view(), name="lead-detail-update"),
]