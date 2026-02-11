# Django URLs Configuration for APIView
# Add this to your urls.py file

from django.urls import path
from .views import GenerateAISuggestionsView

urlpatterns = [
    # ... your existing URL patterns ...
    
    # AI Suggestions endpoint using APIView
    path('api/generate-suggestions/', GenerateAISuggestionsView.as_view(), name='generate_suggestions'),
]