# goals/serializers.py
from rest_framework import serializers
from .models import Goal, GoalTransaction

class GoalSerializer(serializers.ModelSerializer):
    progress_percentage = serializers.ReadOnlyField()
    is_completed = serializers.ReadOnlyField()
    
    class Meta:
        model = Goal
        fields = [
            'id', 'goal_id', 'name', 'description',
            'target_amount', 'current_amount',
            'category', 'target_date',
            'created_at', 'updated_at',
            'customer', 'progress_percentage', 'is_completed'
        ]
        read_only_fields = ['goal_id', 'created_at', 'updated_at', 'current_amount']
    
    def create(self, validated_data):
        # Generate goal_id automatically
        import time
        import random
        validated_data['goal_id'] = f"goal_{int(time.time())}_{random.randint(1000, 9999)}"
        return super().create(validated_data)


class GoalTransactionSerializer(serializers.ModelSerializer):
    goal_name = serializers.CharField(source='goal.name', read_only=True)
    transaction_id = serializers.CharField(source='transaction.transaction_id', read_only=True)
    
    class Meta:
        model = GoalTransaction
        fields = [
            'id', 'goal', 'transaction', 'amount_contributed',
            'created_at', 'goal_name', 'transaction_id'
        ]
        read_only_fields = ['created_at']


class GoalUpdateSerializer(serializers.Serializer):
    """Serializer for updating goal progress"""
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=0)