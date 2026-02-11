# goals/urls.py
from django.urls import path
from . import views

urlpatterns = [
    # Goal CRUD
    path('goals/<int:customer_id>/', views.goal_list_create, name='goal-list-create'),
    path('goals/<int:customer_id>/<int:goal_id>/', views.goal_detail, name='goal-detail'),
    
    # Goal progress
    path('goals/<int:customer_id>/<int:goal_id>/add-progress/', views.goal_add_progress, name='goal-add-progress'),
    
    # Link transaction to goal
    path('goals/link-transaction/', views.link_transaction_to_goal, name='link-transaction-to-goal'),
    
    # Get goal transactions
    path('goals/<int:customer_id>/<int:goal_id>/transactions/', views.goal_transactions, name='goal-transactions'),
]