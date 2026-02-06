"""
API URL Configuration
"""
from django.urls import path
from .views import PredictView, StatusView

urlpatterns = [
    path('predict/', PredictView.as_view(), name='predict'),
    path('status/', StatusView.as_view(), name='status'),
]
