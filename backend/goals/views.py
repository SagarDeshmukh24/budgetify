# goals/views.py
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from decimal import Decimal

from .models import Goal, GoalTransaction
from .serializers import GoalSerializer, GoalTransactionSerializer, GoalUpdateSerializer
from customer.models import Customer


@api_view(['GET', 'POST'])
def goal_list_create(request, customer_id):
    """
    GET: List all goals for a customer
    POST: Create a new goal
    """
    customer = get_object_or_404(Customer, id=customer_id)
    
    if request.method == 'GET':
        goals = Goal.objects.filter(customer=customer)
        serializer = GoalSerializer(goals, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    elif request.method == 'POST':
        data = request.data.copy()
        data['customer'] = customer.id
        
        serializer = GoalSerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
def goal_detail(request, customer_id, goal_id):
    """
    GET: Retrieve a specific goal
    PUT: Update a goal
    DELETE: Delete a goal
    """
    customer = get_object_or_404(Customer, id=customer_id)
    goal = get_object_or_404(Goal, id=goal_id, customer=customer)
    
    if request.method == 'GET':
        serializer = GoalSerializer(goal)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    elif request.method == 'PUT':
        serializer = GoalSerializer(goal, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    elif request.method == 'DELETE':
        goal.delete()
        return Response({'message': 'Goal deleted successfully'}, status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
def goal_add_progress(request, customer_id, goal_id):
    """
    Add progress to a goal (manual update without transaction)
    """
    customer = get_object_or_404(Customer, id=customer_id)
    goal = get_object_or_404(Goal, id=goal_id, customer=customer)
    
    serializer = GoalUpdateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    amount = serializer.validated_data['amount']
    
    # Check if adding this amount exceeds target
    new_amount = goal.current_amount + amount
    if new_amount > goal.target_amount:
        return Response(
            {'error': 'Amount exceeds target goal'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    goal.current_amount = new_amount
    goal.save()
    
    return Response({
        'message': 'Goal progress updated successfully',
        'goal': GoalSerializer(goal).data
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
def link_transaction_to_goal(request):
    """
    Link a transaction to a goal
    Expected data: {
        "goal_id": 1,
        "transaction_id": 1,
        "amount_contributed": 1000.00
    }
    """
    from transaction.models import Transaction  # Update with your actual app name
    
    goal_id = request.data.get('goal_id')
    transaction_id = request.data.get('transaction_id')
    amount_contributed = request.data.get('amount_contributed')
    
    if not all([goal_id, transaction_id, amount_contributed]):
        return Response(
            {'error': 'goal_id, transaction_id, and amount_contributed are required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    goal = get_object_or_404(Goal, id=goal_id)
    transaction = get_object_or_404(Transaction, id=transaction_id)
    
    # Verify the transaction belongs to the same customer
    if transaction.customer_id.id != goal.customer.id:
        return Response(
            {'error': 'Transaction and goal must belong to the same customer'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Check if already linked
    if GoalTransaction.objects.filter(goal=goal, transaction=transaction).exists():
        return Response(
            {'error': 'Transaction already linked to this goal'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    amount = Decimal(str(amount_contributed))
    
    # Check if adding this amount exceeds target
    new_amount = goal.current_amount + amount
    if new_amount > goal.target_amount:
        return Response(
            {'error': 'Amount exceeds target goal'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create the link
    goal_transaction = GoalTransaction.objects.create(
        goal=goal,
        transaction=transaction,
        amount_contributed=amount
    )
    
    # Update goal's current amount
    goal.current_amount = new_amount
    goal.save()
    
    return Response({
        'message': 'Transaction linked to goal successfully',
        'goal': GoalSerializer(goal).data,
        'link': GoalTransactionSerializer(goal_transaction).data
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
def goal_transactions(request, customer_id, goal_id):
    """
    Get all transactions linked to a specific goal
    """
    customer = get_object_or_404(Customer, id=customer_id)
    goal = get_object_or_404(Goal, id=goal_id, customer=customer)
    
    goal_transactions = GoalTransaction.objects.filter(goal=goal)
    serializer = GoalTransactionSerializer(goal_transactions, many=True)
    
    return Response(serializer.data, status=status.HTTP_200_OK)